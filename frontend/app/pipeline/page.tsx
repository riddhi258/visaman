"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  Target, Users, FileText, ClipboardList, Mail,
  BookOpen, Plane, ArrowLeft, ArrowRight, Send, CheckCircle,
  Calendar, Flag, Loader2,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { applicantsApi } from "@/lib/api";
import { STAGE_ORDER, STAGE_META, ROLE_STAGES, ROLE_REQUESTS, type Applicant, type StageId } from "@/lib/types";
import { getInitials, ROLE_META, cn, formatDate } from "@/lib/utils";
import SendBackModal, { RequestModal, CloseModal } from "@/components/pipeline/SendBackModal";

const STAGE_ICONS: Record<StageId, React.ElementType> = {
  lead_generation: Target,
  counselling: Users,
  documentation: FileText,
  application: ClipboardList,
  offer_letter: Mail,
  visa_filing: BookOpen,
  post_visa: Plane,
};

export default function PipelinePage() {
  const profile = useAuthStore((s) => s.profile);
  const qc = useQueryClient();
  const [backModal, setBackModal] = useState<Applicant | null>(null);
  const [reqModal, setReqModal] = useState<Applicant | null>(null);
  const [closeModal, setCloseModal] = useState<Applicant | null>(null);

  const isOwner = profile?.role === "owner";
  const myStages = isOwner ? STAGE_ORDER : (ROLE_STAGES[profile?.role ?? "counsellor"] ?? []);

  const { data: allApplicants = [], isLoading } = useQuery<Applicant[]>({
    queryKey: ["applicants", "pipeline"],
    queryFn: () => applicantsApi.list({ closed: false }).then((r) => r.data),
    refetchInterval: 30_000,
  });

  const forwardMutation = useMutation({
    mutationFn: (id: string) => applicantsApi.forward(id),
    onSuccess: () => {
      toast.success("Moved forward — unassigned for next stage");
      qc.invalidateQueries({ queryKey: ["applicants"] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Failed to move forward"),
  });

  const pickupMutation = useMutation({
    mutationFn: (id: string) => applicantsApi.pickUp(id),
    onSuccess: () => {
      toast.success("Applicant picked up!");
      qc.invalidateQueries({ queryKey: ["applicants"] });
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Failed to pick up"),
  });

  if (!profile) return null;

  const visibleStages = STAGE_ORDER.filter((s) => myStages.includes(s));

  const getStageApplicants = (stage: StageId) => {
    if (isOwner) {
      return allApplicants.filter((a) => a.current_stage === stage);
    }
    // Non-owner: only see their own assigned applicants
    return allApplicants.filter(
      (a) => a.current_stage === stage && a.stage_assignee_id === profile.id
    );
  };

  const myQueueCount = allApplicants.filter(
    (a) => myStages.includes(a.current_stage) && !a.stage_assignee_id
  ).length;

  return (
    <div className="flex flex-col h-full -m-5">
      {/* Header */}
      <div className="px-6 py-4 bg-white border-b border-gray-100 flex items-center gap-3 flex-shrink-0">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Pipeline</h1>
          <p className="text-xs text-gray-500 mt-0.5 flex items-center gap-3">
            <span className="deadline-stage">Blue = stage deadline</span>
            <span className="deadline-app">Green = app deadline</span>
            {!isOwner && (
              <span className="text-gray-400">
                Showing your assigned applicants only
              </span>
            )}
          </p>
        </div>
        {!isOwner && myQueueCount > 0 && (
          <div className="ml-auto flex items-center gap-2 px-3 py-1.5 bg-amber-50 border border-amber-200 rounded-lg">
            <span className="text-xs text-amber-700 font-medium">
              {myQueueCount} unassigned in your queue
            </span>
          </div>
        )}
      </div>

      {/* Kanban */}
      {isLoading ? (
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="animate-spin text-gray-400" size={28} />
        </div>
      ) : (
        <div className="flex-1 overflow-x-auto p-5">
          <div className="flex gap-4 h-full min-h-0" style={{ width: `${visibleStages.length * 210}px` }}>
            {visibleStages.map((stageId) => {
              const meta = STAGE_META[stageId];
              const Icon = STAGE_ICONS[stageId];
              const aps = getStageApplicants(stageId);

              // Unassigned count visible at this stage (for owner)
              const unassigned = allApplicants.filter(
                (a) => a.current_stage === stageId && !a.stage_assignee_id
              ).length;

              return (
                <div key={stageId} className="flex flex-col w-[200px] flex-shrink-0">
                  {/* Column header */}
                  <div
                    className="rounded-t-xl px-3 py-2.5 border border-b-0"
                    style={{
                      background: meta.bg,
                      borderColor: meta.color + "33",
                    }}
                  >
                    <div
                      className="w-6 h-6 rounded-md flex items-center justify-center mb-1.5"
                      style={{ background: meta.color + "22" }}
                    >
                      <Icon size={13} style={{ color: meta.color }} />
                    </div>
                    <div className="text-xs font-semibold" style={{ color: meta.textColor }}>
                      {meta.name}
                    </div>
                    <div className="flex items-center gap-1.5 mt-0.5">
                      <span className="text-[11px]" style={{ color: meta.color }}>
                        {aps.length} assigned
                      </span>
                      {isOwner && unassigned > 0 && (
                        <span className="pill-amber text-[10px] py-0">{unassigned} waiting</span>
                      )}
                    </div>
                  </div>

                  {/* Cards */}
                  <div
                    className="flex-1 overflow-y-auto p-1.5 rounded-b-xl border border-t-0"
                    style={{
                      background: meta.bg + "18",
                      borderColor: meta.color + "33",
                      maxHeight: "calc(100vh - 220px)",
                    }}
                  >
                    {aps.length === 0 ? (
                      <div className="text-center text-xs text-gray-400 py-8">
                        {isOwner ? "No applicants" : "None assigned to you"}
                      </div>
                    ) : (
                      aps.map((ap) => (
                        <ApplicantCard
                          key={ap.id}
                          applicant={ap}
                          stageId={stageId}
                          isOwner={isOwner}
                          profileId={profile.id}
                          profileRole={profile.role}
                          onForward={() => forwardMutation.mutate(ap.id)}
                          onBack={() => setBackModal(ap)}
                          onRequest={() => setReqModal(ap)}
                          onClose={() => setCloseModal(ap)}
                          onPickup={() => pickupMutation.mutate(ap.id)}
                        />
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Modals */}
      {backModal && (
        <SendBackModal
          applicant={backModal}
          onClose={() => setBackModal(null)}
        />
      )}
      {reqModal && (
        <RequestModal
          applicant={reqModal}
          role={profile.role}
          onClose={() => setReqModal(null)}
        />
      )}
      {closeModal && (
        <CloseModal
          applicant={closeModal}
          onClose={() => setCloseModal(null)}
        />
      )}
    </div>
  );
}

// ── Applicant Card ─────────────────────────────────────────────
function ApplicantCard({
  applicant: ap,
  stageId,
  isOwner,
  profileId,
  profileRole,
  onForward,
  onBack,
  onRequest,
  onClose,
  onPickup,
}: {
  applicant: Applicant;
  stageId: StageId;
  isOwner: boolean;
  profileId: string;
  profileRole: string;
  onForward: () => void;
  onBack: () => void;
  onRequest: () => void;
  onClose: () => void;
  onPickup: () => void;
}) {
  const isAssignedToMe = ap.stage_assignee_id === profileId;
  const isUnassigned = !ap.stage_assignee_id;
  const canAct = isOwner || isAssignedToMe;

  const statusDot: Record<string, string> = {
    new: "bg-blue-500", "on-track": "bg-green-500",
    urgent: "bg-red-500", "on-hold": "bg-amber-500",
  };

  return (
    <div
      className={cn(
        "pipeline-card",
        isAssignedToMe && "mine",
        isUnassigned && "unassigned"
      )}
    >
      {/* Top */}
      <div className="flex items-start gap-2 mb-2">
        <span className="text-base leading-none mt-0.5">{ap.country?.flag_emoji || "🌐"}</span>
        <div className="flex-1 min-w-0">
          <div className="text-xs font-semibold text-gray-900 truncate">{ap.full_name}</div>
          <div className="text-[10px] text-gray-400 truncate">{ap.country?.name}</div>
        </div>
        <div className={cn("w-2 h-2 rounded-full flex-shrink-0 mt-1", statusDot[ap.status] || "bg-gray-300")} />
      </div>

      {/* Deadlines */}
      <div className="flex gap-1.5 flex-wrap mb-2">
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
      </div>

      {/* Assignee */}
      <div className="mb-2">
        {isUnassigned ? (
          <span className="pill-amber text-[10px]">⏳ Waiting</span>
        ) : (
          <span className="pill-blue text-[10px] flex items-center gap-1">
            {ap.assignee ? getInitials(ap.assignee.full_name) : "?"}
            {isAssignedToMe ? " (you)" : ap.assignee ? ` ${ap.assignee.full_name.split(" ")[0]}` : ""}
          </span>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap gap-1">
        {isUnassigned && !isOwner && (
          <button
            className="px-2 py-1 rounded-full bg-amber-500 text-white text-[10px] font-medium hover:bg-amber-600 transition-colors"
            onClick={onPickup}
          >
            Pick up
          </button>
        )}
        {canAct && STAGE_ORDER.indexOf(stageId) > 0 && (
          <button
            className="px-2 py-1 rounded-full bg-red-500 text-white text-[10px] font-medium hover:bg-red-600"
            onClick={onBack}
          >
            ← Back
          </button>
        )}
        {canAct && STAGE_ORDER.indexOf(stageId) < STAGE_ORDER.length - 1 && (
          <button
            className="px-2 py-1 rounded-full bg-green-600 text-white text-[10px] font-medium hover:bg-green-700"
            onClick={onForward}
          >
            Fwd →
          </button>
        )}
        {canAct && ROLE_REQUESTS[profileRole as keyof typeof ROLE_REQUESTS]?.length > 0 && (
          <button
            className="px-2 py-1 rounded-full bg-brand-600 text-white text-[10px] font-medium hover:bg-brand-700"
            onClick={onRequest}
          >
            <Send size={9} className="inline mr-0.5" />
            Req
          </button>
        )}
        {isOwner && stageId === "post_visa" && (
          <button
            className="px-2 py-1 rounded-full bg-gray-700 text-white text-[10px] font-medium hover:bg-gray-800"
            onClick={onClose}
          >
            <CheckCircle size={9} className="inline mr-0.5" />
            Close
          </button>
        )}
      </div>
    </div>
  );
}
