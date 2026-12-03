"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { CheckCircle, Loader2, Calendar, Flag } from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { applicantsApi } from "@/lib/api";
import { STAGE_META, ROLE_STAGES, type Applicant } from "@/lib/types";
import { formatDate } from "@/lib/utils";

export default function QueuePage() {
  const profile = useAuthStore((s) => s.profile);
  const qc = useQueryClient();

  const { data: allAps = [], isLoading } = useQuery<Applicant[]>({
    queryKey: ["applicants", "queue"],
    queryFn: () => applicantsApi.list({ closed: false }).then((r) => r.data),
    refetchInterval: 20_000,
  });

  const myStages = ROLE_STAGES[profile?.role ?? "counsellor"] ?? [];
  const queue = allAps.filter(
    (a) => myStages.includes(a.current_stage) && !a.stage_assignee_id
  );

  const pickup = useMutation({
    mutationFn: (id: string) => applicantsApi.pickUp(id),
    onSuccess: () => {
      toast.success("Applicant picked up — go to My applicants to start working.");
      qc.invalidateQueries({ queryKey: ["applicants"] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Failed to pick up"),
  });

  return (
    <div className="max-w-2xl space-y-4">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Incoming queue</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Applicants at your stage waiting to be picked up. Pick up to start working.
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-40">
          <Loader2 className="animate-spin text-gray-300" size={24} />
        </div>
      ) : queue.length === 0 ? (
        <div className="visman-card p-10 text-center">
          <CheckCircle size={32} className="text-green-400 mx-auto mb-3" />
          <p className="text-sm font-medium text-gray-700">All caught up!</p>
          <p className="text-xs text-gray-400 mt-1">No applicants waiting in your queue.</p>
        </div>
      ) : (
        <div className="space-y-3">
          {queue.map((ap) => {
            const meta = STAGE_META[ap.current_stage];
            return (
              <div
                key={ap.id}
                className="visman-card p-4 flex items-center gap-4 border-dashed"
              >
                <span className="text-3xl leading-none flex-shrink-0">
                  {ap.country?.flag_emoji || "🌐"}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-semibold text-gray-900">{ap.full_name}</div>
                  <div className="text-xs text-gray-500 mt-0.5">
                    {ap.country?.name} · {ap.course}
                  </div>
                  <div className="flex gap-2 mt-2 flex-wrap">
                    <span
                      className="pill text-[10px]"
                      style={{ background: meta.bg, color: meta.color }}
                    >
                      {meta.name}
                    </span>
                    {ap.stage_deadline && (
                      <span className="deadline-stage text-[10px] flex items-center gap-1">
                        <Calendar size={9} /> {formatDate(ap.stage_deadline, "dd MMM")}
                      </span>
                    )}
                    {ap.app_deadline && (
                      <span className="deadline-app text-[10px] flex items-center gap-1">
                        <Flag size={9} /> {formatDate(ap.app_deadline, "dd MMM")}
                      </span>
                    )}
                    <span
                      className={`pill text-[10px] ${
                        ap.status === "urgent" ? "pill-red" : "pill-gray"
                      }`}
                    >
                      {ap.status}
                    </span>
                  </div>
                </div>
                <button
                  className="btn text-xs bg-amber-500 text-white hover:bg-amber-600 gap-1.5 flex-shrink-0"
                  onClick={() => pickup.mutate(ap.id)}
                  disabled={pickup.isPending}
                >
                  {pickup.isPending ? (
                    <Loader2 size={12} className="animate-spin" />
                  ) : (
                    "✋ Pick up"
                  )}
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
