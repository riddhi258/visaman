"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Plus, X, CheckCircle, Loader2, Trash2 } from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { teamApi, tasksApi, applicantsApi } from "@/lib/api";
import { STAGE_META, type Applicant, type Task } from "@/lib/types";
import { getInitials, ROLE_META, formatDate, cn } from "@/lib/utils";

interface TeamMember {
  id: string;
  full_name: string;
  role: string;
  email: string;
}

interface TaskModalState {
  personId: string;
  personName: string;
}

export default function TeamPage() {
  const profile = useAuthStore((s) => s.profile);
  const qc = useQueryClient();
  const [taskModal, setTaskModal] = useState<TaskModalState | null>(null);

  const { data: team = [], isLoading } = useQuery<TeamMember[]>({
    queryKey: ["team"],
    queryFn: () => teamApi.list().then((r) => r.data.filter((p: TeamMember) => p.role !== "owner")),
  });

  const { data: allAps = [] } = useQuery<Applicant[]>({
    queryKey: ["applicants", "all"],
    queryFn: () => applicantsApi.list({ closed: false }).then((r) => r.data),
  });

  const { data: allTasks = [] } = useQuery<Task[]>({
    queryKey: ["tasks"],
    queryFn: () => tasksApi.list().then((r) => r.data),
  });

  const toggleTask = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      tasksApi.toggle(id, done),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });

  const deleteTask = useMutation({
    mutationFn: (id: string) => tasksApi.delete(id),
    onSuccess: () => {
      toast.success("Task deleted");
      qc.invalidateQueries({ queryKey: ["tasks"] });
    },
  });

  if (!profile) return null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Team tasks</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Monitor each team member's daily work and assign tasks directly.
        </p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-40">
          <Loader2 className="animate-spin text-gray-300" size={24} />
        </div>
      ) : (
        <div className="space-y-4">
          {team.map((member) => {
            const rm = ROLE_META[member.role as keyof typeof ROLE_META];
            const activeAps = allAps.filter((a) => a.stage_assignee_id === member.id);
            const memberTasks = allTasks.filter((t) => t.assigned_to === member.id);
            const pendingCount = memberTasks.filter((t) => !t.is_done).length;

            return (
              <div key={member.id} className="visman-card overflow-hidden">
                {/* Header */}
                <div className="flex items-center gap-3 px-5 py-3.5 border-b border-gray-100">
                  <div
                    className="avatar w-9 h-9 text-sm flex-shrink-0"
                    style={{ background: rm.bg, color: rm.color, borderColor: rm.color + "44" }}
                  >
                    {getInitials(member.full_name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-sm font-semibold text-gray-900">{member.full_name}</div>
                    <div className="text-xs text-gray-400">
                      {rm.label} · {activeAps.length} active applicants
                    </div>
                  </div>
                  <button
                    className="btn-primary text-xs gap-1.5"
                    onClick={() => setTaskModal({ personId: member.id, personName: member.full_name })}
                  >
                    <Plus size={13} /> Add task
                  </button>
                </div>

                {/* Two-column grid */}
                <div className="grid grid-cols-2 divide-x divide-gray-100">
                  {/* Active applicants */}
                  <div>
                    <div className="px-5 py-2.5 border-b border-gray-50">
                      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">
                        Today's work ({activeAps.length})
                      </span>
                    </div>
                    {activeAps.length === 0 ? (
                      <div className="px-5 py-4 text-xs text-gray-400">No active applicants</div>
                    ) : (
                      activeAps.map((ap) => {
                        const meta = STAGE_META[ap.current_stage];
                        return (
                          <div
                            key={ap.id}
                            className="flex items-center gap-3 px-5 py-2.5 border-b border-gray-50 last:border-0"
                          >
                            <span className="text-base leading-none flex-shrink-0">
                              {ap.country?.flag_emoji || "🌐"}
                            </span>
                            <div className="flex-1 min-w-0">
                              <div className="text-xs font-medium text-gray-900 truncate">
                                {ap.full_name}
                              </div>
                              <div className="text-[10px] text-gray-400">
                                {ap.country?.name} · {meta.short}
                              </div>
                            </div>
                            {ap.stage_deadline && (
                              <span className="deadline-stage text-[10px] flex-shrink-0">
                                {formatDate(ap.stage_deadline, "dd MMM")}
                              </span>
                            )}
                          </div>
                        );
                      })
                    )}
                  </div>

                  {/* Tasks */}
                  <div>
                    <div className="px-5 py-2.5 border-b border-gray-50">
                      <span className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">
                        Assigned tasks ({pendingCount} pending)
                      </span>
                    </div>
                    {memberTasks.length === 0 ? (
                      <div className="px-5 py-4 text-xs text-gray-400">No tasks assigned.</div>
                    ) : (
                      memberTasks.map((task) => (
                        <div
                          key={task.id}
                          className="task-row"
                        >
                          <button
                            className={cn(
                              "w-4 h-4 rounded flex items-center justify-center border flex-shrink-0 transition-colors",
                              task.is_done
                                ? "bg-green-600 border-green-600"
                                : "border-gray-300 hover:border-brand-500"
                            )}
                            onClick={() => toggleTask.mutate({ id: task.id, done: !task.is_done })}
                          >
                            {task.is_done && <CheckCircle size={10} color="#fff" />}
                          </button>
                          <div className="flex-1 min-w-0">
                            <div
                              className={cn(
                                "text-xs text-gray-900 truncate",
                                task.is_done && "line-through text-gray-400"
                              )}
                            >
                              {task.title}
                            </div>
                            {task.due_date && (
                              <div className="text-[10px] text-gray-400 mt-0.5">
                                Due {formatDate(task.due_date, "dd MMM")}
                              </div>
                            )}
                          </div>
                          <button
                            className="p-1 rounded text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors flex-shrink-0"
                            onClick={() => deleteTask.mutate(task.id)}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Add task modal */}
      {taskModal && (
        <AddTaskModal
          personId={taskModal.personId}
          personName={taskModal.personName}
          onClose={() => setTaskModal(null)}
        />
      )}
    </div>
  );
}

// ── ADD TASK MODAL ─────────────────────────────────────────────
function AddTaskModal({
  personId,
  personName,
  onClose,
}: {
  personId: string;
  personName: string;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [due, setDue] = useState("");
  const [desc, setDesc] = useState("");
  const [err, setErr] = useState(false);

  const mutation = useMutation({
    mutationFn: () =>
      tasksApi.create({
        assigned_to: personId,
        title,
        description: desc || undefined,
        due_date: due || undefined,
      }),
    onSuccess: () => {
      toast.success("Task assigned successfully");
      qc.invalidateQueries({ queryKey: ["tasks"] });
      onClose();
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Failed"),
  });

  function submit() {
    if (!title.trim()) { setErr(true); return; }
    mutation.mutate();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-[1px]">
      <div className="bg-white rounded-2xl shadow-modal w-full max-w-sm p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-900">
            Assign task to {personName}
          </h2>
          <button onClick={onClose} className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Task description *</label>
            <input
              className={cn("input", err && "border-red-400")}
              placeholder="e.g. Follow up with Arjun Patel regarding SOP…"
              value={title}
              onChange={(e) => { setTitle(e.target.value); setErr(false); }}
            />
            {err && <p className="text-xs text-red-600 mt-1">Task description cannot be empty.</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Due date (optional)</label>
            <input
              type="date"
              className="input"
              value={due}
              onChange={(e) => setDue(e.target.value)}
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Additional notes (optional)</label>
            <textarea
              className="textarea"
              placeholder="Any extra context for this task…"
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              rows={2}
            />
          </div>
        </div>

        <div className="flex gap-2 justify-end mt-5">
          <button className="btn-secondary text-xs" onClick={onClose}>Cancel</button>
          <button
            className="btn-primary text-xs"
            onClick={submit}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? (
              <><Loader2 size={13} className="animate-spin" /> Assigning…</>
            ) : (
              "Assign task"
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
