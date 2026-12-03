"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  Users, Clock, CheckCircle, AlertCircle, Inbox,
  UserCheck, ArrowRight, IndianRupee, Loader2,
} from "lucide-react";
import Link from "next/link";
import { useAuthStore } from "@/lib/store";
import { applicantsApi, tasksApi, financeApi, analyticsApi } from "@/lib/api";
import { STAGE_META, STAGE_ORDER, ROLE_STAGES, type Applicant, type Task } from "@/lib/types";
import { formatCurrency, formatDate, getInitials, ROLE_META, STATUS_STYLES, cn } from "@/lib/utils";

export default function DashboardPage() {
  const profile = useAuthStore((s) => s.profile);
  if (!profile) return null;

  const roleMap: Record<string, React.ReactNode> = {
    owner:       <OwnerDashboard />,
    counsellor:  <StaffDashboard />,
    doc_officer: <StaffDashboard />,
    visa_officer:<StaffDashboard />,
    accounts:    <AccountsDashboard />,
    student:     <StudentDashboard />,
  };

  return roleMap[profile.role] ?? <StaffDashboard />;
}

// ── STAT CARD ─────────────────────────────────────────────────
function StatCard({
  label, value, change, icon: Icon, color, bg,
}: {
  label: string; value: string | number; change?: string;
  icon: React.ElementType; color: string; bg: string;
}) {
  return (
    <div className="visman-card p-4">
      <div className="flex items-start justify-between">
        <div>
          <div className="text-xs text-gray-500 mb-1">{label}</div>
          <div className="text-2xl font-semibold text-gray-900">{value}</div>
          {change && (
            <div className={cn("text-xs mt-1", change.startsWith("+") ? "text-green-600" : "text-red-600")}>
              {change} this month
            </div>
          )}
        </div>
        <div className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: bg }}>
          <Icon size={17} style={{ color }} />
        </div>
      </div>
    </div>
  );
}

// ── OWNER DASHBOARD ───────────────────────────────────────────
function OwnerDashboard() {
  const { data: overview, isLoading } = useQuery({
    queryKey: ["analytics", "overview"],
    queryFn: () => analyticsApi.overview().then((r) => r.data),
  });
  const { data: teamData = [] } = useQuery({
    queryKey: ["analytics", "team"],
    queryFn: () => analyticsApi.team().then((r) => r.data),
  });
  const { data: allAps = [] } = useQuery<Applicant[]>({
    queryKey: ["applicants", "recent"],
    queryFn: () => applicantsApi.list({ closed: false }).then((r) => r.data),
  });

  if (isLoading) return <DashLoader />;

  const recentAps = allAps.slice(0, 6);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Owner dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">Full overview — applicants, team workload, pipeline.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Total applicants" value={overview?.total ?? 0}         change="+12%"    icon={Users}       color="#4f46e5" bg="#eef2ff" />
        <StatCard label="Active cases"     value={overview?.active ?? 0}        change={undefined} icon={Clock}       color="#d97706" bg="#fffbeb" />
        <StatCard label="Closed cases"     value={overview?.closed ?? 0}        change="+18%"    icon={CheckCircle} color="#16a34a" bg="#f0fdf4" />
        <StatCard label="Unassigned"       value={overview?.unassigned ?? 0}    change={undefined} icon={AlertCircle}  color="#dc2626" bg="#fef2f2" />
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Pipeline overview */}
        <div className="visman-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Pipeline overview</h3>
            <Link href="/pipeline" className="text-xs text-brand-600 hover:text-brand-700">View pipeline →</Link>
          </div>
          {STAGE_ORDER.map((s) => {
            const meta = STAGE_META[s];
            const cnt = overview?.stage_distribution?.[s] ?? 0;
            const pct = overview?.total ? Math.round((cnt / overview.total) * 100) : 0;
            return (
              <div key={s} className="mb-3">
                <div className="flex items-center justify-between mb-1">
                  <div className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{ background: meta.color }} />
                    <span className="text-xs text-gray-600">{meta.name}</span>
                  </div>
                  <span className="text-xs font-semibold text-gray-800">{cnt}</span>
                </div>
                <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all"
                    style={{ width: `${Math.max(pct, 2)}%`, background: meta.color }}
                  />
                </div>
              </div>
            );
          })}
        </div>

        {/* Team workload */}
        <div className="visman-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900">Team workload</h3>
            <Link href="/team" className="text-xs text-brand-600 hover:text-brand-700">Manage tasks →</Link>
          </div>
          <div className="space-y-1">
            {teamData.map((p: any) => {
              const rm = ROLE_META[p.role as keyof typeof ROLE_META];
              return (
                <div key={p.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                  <div
                    className="avatar w-7 h-7 text-[10px] flex-shrink-0"
                    style={{ background: rm.bg, color: rm.color, borderColor: rm.color + "44" }}
                  >
                    {getInitials(p.full_name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-gray-900 truncate">{p.full_name}</div>
                    <div className="text-[10px] text-gray-400">{rm.label}</div>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <span className="pill-blue text-[10px]">{p.active_applicants} active</span>
                    {p.pending_tasks > 0 && (
                      <span className="pill-amber text-[10px]">{p.pending_tasks} tasks</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Recent applicants */}
      <div className="visman-card p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-sm font-semibold text-gray-900">Recent applicants</h3>
          <Link href="/applicants" className="text-xs text-brand-600 hover:text-brand-700">View all →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="visman-table">
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Country</th>
                <th>Stage</th>
                <th>Assigned to</th>
                <th>Stage DL</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {recentAps.map((ap) => {
                const meta = STAGE_META[ap.current_stage];
                const ss = STATUS_STYLES[ap.status];
                return (
                  <tr key={ap.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <span>{ap.country?.flag_emoji || "🌐"}</span>
                        <div>
                          <div className="font-medium text-gray-900 text-xs">{ap.full_name}</div>
                          <div className="text-[10px] text-gray-400">{ap.course}</div>
                        </div>
                      </div>
                    </td>
                    <td className="text-xs text-gray-600">{ap.country?.name}</td>
                    <td>
                      <span className="pill text-[10px]" style={{ background: meta.bg, color: meta.color }}>
                        {meta.short}
                      </span>
                    </td>
                    <td className="text-xs text-gray-600">
                      {ap.assignee?.full_name || <span className="pill-amber text-[10px]">Unassigned</span>}
                    </td>
                    <td>
                      {ap.stage_deadline ? (
                        <span className="deadline-stage text-[10px]">{formatDate(ap.stage_deadline, "dd MMM")}</span>
                      ) : "—"}
                    </td>
                    <td>
                      <span className={cn("pill text-[10px]", ss.bg, ss.text)}>{ss.label}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

// ── STAFF DASHBOARD (Counsellor / Doc Officer / Visa Officer) ──
function StaffDashboard() {
  const profile = useAuthStore((s) => s.profile);
  const qc = useQueryClient();

  const { data: allAps = [] } = useQuery<Applicant[]>({
    queryKey: ["applicants", "all"],
    queryFn: () => applicantsApi.list({ closed: false }).then((r) => r.data),
    enabled: !!profile,
  });

  const myStages = ROLE_STAGES[profile?.role ?? "counsellor"] ?? [];
  const myWork = allAps.filter((a) => a.stage_assignee_id === profile?.id);
  const myQueue = allAps.filter(
    (a) => myStages.includes(a.current_stage) && !a.stage_assignee_id
  );

  const { data: tasks = [] } = useQuery<Task[]>({
    queryKey: ["tasks"],
    queryFn: () => tasksApi.list().then((r) => r.data),
  });

  const toggleTask = useMutation({
    mutationFn: ({ id, done }: { id: string; done: boolean }) =>
      tasksApi.toggle(id, done),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["tasks"] }),
  });

  const myTasks = tasks.filter((t) => t.assigned_to === profile?.id);
  const rm = profile ? ROLE_META[profile.role] : null;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">
          Welcome, {profile?.full_name.split(" ")[0]} 👋
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">{rm?.label} dashboard</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-3 gap-4">
        <StatCard label="In queue"      value={myQueue.length} icon={Inbox}      color="#f59e0b" bg="#fffbeb" />
        <StatCard label="My active"     value={myWork.length}  icon={UserCheck}  color="#4f46e5" bg="#eef2ff" />
        <StatCard label="Done this month" value={8}            icon={CheckCircle} color="#16a34a" bg="#f0fdf4" change="+2%" />
      </div>

      <div className="grid grid-cols-2 gap-5">
        {/* Queue */}
        <div className="visman-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900 flex items-center gap-2">
              Incoming queue
              {myQueue.length > 0 && (
                <span className="w-5 h-5 rounded-full bg-amber-500 text-white text-[9px] font-bold flex items-center justify-center">
                  {myQueue.length}
                </span>
              )}
            </h3>
            <Link href="/queue" className="text-xs text-brand-600">View all →</Link>
          </div>
          {myQueue.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-6">Queue is empty. ✓</p>
          ) : (
            myQueue.slice(0, 4).map((ap) => {
              const meta = STAGE_META[ap.current_stage];
              return (
                <div key={ap.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                  <span className="text-base">{ap.country?.flag_emoji || "🌐"}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-gray-900 truncate">{ap.full_name}</div>
                    <div className="text-[10px] text-gray-400">{ap.country?.name}</div>
                  </div>
                  <span className="deadline-stage text-[10px]">
                    {ap.stage_deadline ? formatDate(ap.stage_deadline, "dd MMM") : "—"}
                  </span>
                </div>
              );
            })
          )}
        </div>

        {/* My work */}
        <div className="visman-card p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-sm font-semibold text-gray-900">My work</h3>
            {myWork.length > 0 && (
              <Link href="/my-applicants" className="text-xs text-brand-600">Open workspace →</Link>
            )}
          </div>
          {myWork.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-6">No applicants assigned yet.</p>
          ) : (
            myWork.map((ap) => {
              const meta = STAGE_META[ap.current_stage];
              return (
                <div key={ap.id} className="flex items-center gap-3 py-2 border-b border-gray-50 last:border-0">
                  <span className="text-base">{ap.country?.flag_emoji || "🌐"}</span>
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-medium text-gray-900 truncate">{ap.full_name}</div>
                    <div className="text-[10px] text-gray-400">
                      {ap.country?.name} · {meta.short}
                    </div>
                  </div>
                  {ap.stage_deadline && (
                    <span className="deadline-stage text-[10px]">{formatDate(ap.stage_deadline, "dd MMM")}</span>
                  )}
                </div>
              );
            })
          )}
        </div>
      </div>

      {/* Tasks */}
      {myTasks.length > 0 && (
        <div className="visman-card overflow-hidden">
          <div className="px-5 py-3 border-b border-gray-100">
            <h3 className="text-sm font-semibold text-gray-900">Tasks assigned to me</h3>
          </div>
          {myTasks.map((t) => (
            <div key={t.id} className="task-row">
              <button
                className={cn(
                  "w-4 h-4 rounded flex items-center justify-center border flex-shrink-0 transition-colors",
                  t.is_done
                    ? "bg-green-600 border-green-600 text-white"
                    : "border-gray-300 hover:border-brand-500"
                )}
                onClick={() => toggleTask.mutate({ id: t.id, done: !t.is_done })}
              >
                {t.is_done && <CheckCircle size={10} />}
              </button>
              <div className="flex-1 min-w-0">
                <div className={cn("text-xs text-gray-900", t.is_done && "line-through text-gray-400")}>
                  {t.title}
                </div>
                {t.due_date && (
                  <div className="text-[10px] text-gray-400 mt-0.5">
                    Due {formatDate(t.due_date, "dd MMM")} · from Owner
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ── ACCOUNTS DASHBOARD ────────────────────────────────────────
function AccountsDashboard() {
  const { data: summary } = useQuery({
    queryKey: ["finance", "summary"],
    queryFn: () => financeApi.summary().then((r) => r.data),
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Accounts dashboard</h1>
        <p className="text-sm text-gray-500 mt-0.5">Fee collection and commission tracking.</p>
      </div>
      <div className="grid grid-cols-4 gap-4">
        <StatCard label="Collected"  value={formatCurrency(summary?.collected ?? 0)}  change="+8%"  icon={CheckCircle}  color="#16a34a" bg="#f0fdf4" />
        <StatCard label="Pending"    value={formatCurrency(summary?.pending ?? 0)}                  icon={Clock}        color="#d97706" bg="#fffbeb" />
        <StatCard label="Overdue"    value={formatCurrency(summary?.overdue ?? 0)}                  icon={AlertCircle}  color="#dc2626" bg="#fef2f2" />
        <StatCard label="Commission" value="₹84,000"                                                icon={IndianRupee}  color="#4f46e5" bg="#eef2ff" />
      </div>
      <div className="visman-card p-5">
        <p className="text-xs text-gray-400 text-center py-8">
          View detailed payment records in the{" "}
          <Link href="/finance" className="text-brand-600">Finance</Link> section.
        </p>
      </div>
    </div>
  );
}

// ── STUDENT DASHBOARD ─────────────────────────────────────────
function StudentDashboard() {
  const profile = useAuthStore((s) => s.profile);

  const { data: aps = [] } = useQuery<Applicant[]>({
    queryKey: ["my-application"],
    queryFn: () => applicantsApi.list({}).then((r) => r.data),
    enabled: !!profile,
  });

  const ap = aps[0];
  if (!ap) return (
    <div className="text-center py-16 text-gray-400 text-sm">
      No application found. Contact your consultancy.
    </div>
  );

  const meta = STAGE_META[ap.current_stage];
  const stageIdx = STAGE_ORDER.indexOf(ap.current_stage);
  const pct = Math.round(((stageIdx + 1) / STAGE_ORDER.length) * 100);

  return (
    <div className="space-y-5 max-w-2xl">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">
          Hello, {profile?.full_name.split(" ")[0]}! 👋
        </h1>
        <p className="text-sm text-gray-500 mt-0.5">Here is your visa application status.</p>
      </div>

      {/* Current stage */}
      <div className="visman-card p-6">
        <div className="flex items-center gap-4 mb-5">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0"
            style={{ background: meta.bg }}
          >
            <span className="text-xl">{ap.country?.flag_emoji || "🌐"}</span>
          </div>
          <div className="flex-1">
            <div className="text-base font-semibold text-gray-900">{ap.full_name}</div>
            <div className="text-xs text-gray-500">{ap.country?.name} · {ap.course}</div>
          </div>
          <span className="pill" style={{ background: meta.bg, color: meta.color }}>
            {meta.name}
          </span>
        </div>

        {/* Progress bar */}
        <div className="mb-2">
          <div className="flex justify-between text-xs text-gray-500 mb-1.5">
            <span>Overall progress</span>
            <span className="font-medium">{pct}%</span>
          </div>
          <div className="flex gap-1">
            {STAGE_ORDER.map((s, i) => (
              <div
                key={s}
                className="flex-1 h-2 rounded-full"
                style={{ background: i <= stageIdx ? STAGE_META[s].color : "#e5e7eb" }}
              />
            ))}
          </div>
        </div>
        <div className="text-xs text-gray-400 mb-4">
          Stage {stageIdx + 1} of {STAGE_ORDER.length}
        </div>

        {/* Deadlines */}
        <div className="flex gap-3 flex-wrap">
          {ap.stage_deadline && (
            <div className="flex items-center gap-2 px-3 py-2 bg-blue-50 rounded-xl">
              <div className="w-2 h-2 rounded-full bg-blue-500" />
              <div>
                <div className="text-[10px] text-gray-400">Stage deadline</div>
                <div className="text-xs font-semibold text-blue-700">
                  {formatDate(ap.stage_deadline)}
                </div>
              </div>
            </div>
          )}
          {ap.app_deadline && (
            <div className="flex items-center gap-2 px-3 py-2 bg-green-50 rounded-xl">
              <div className="w-2 h-2 rounded-full bg-green-500" />
              <div>
                <div className="text-[10px] text-gray-400">Application deadline</div>
                <div className="text-xs font-semibold text-green-700">
                  {formatDate(ap.app_deadline)}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Details */}
      <div className="visman-card p-5">
        <h3 className="text-sm font-semibold text-gray-900 mb-3">Application details</h3>
        {[
          ["Country",    `${ap.country?.flag_emoji} ${ap.country?.name}`],
          ["Course",     ap.course || "—"],
          ["University", ap.university || "—"],
          ["Counsellor", ap.assignee?.full_name || "—"],
          ["Applied on", formatDate(ap.created_at)],
        ].map(([l, v]) => (
          <div key={l} className="flex justify-between py-2 border-b border-gray-50 last:border-0">
            <span className="text-xs text-gray-500">{l}</span>
            <span className="text-xs font-medium text-gray-900">{v}</span>
          </div>
        ))}
      </div>

      <div className="visman-card p-5 text-center">
        <p className="text-xs text-gray-500 mb-3">
          View and upload your required documents in the Documents section.
        </p>
        <Link href="/documents" className="btn-primary text-xs inline-flex">
          Go to Documents →
        </Link>
      </div>
    </div>
  );
}

function DashLoader() {
  return (
    <div className="flex items-center justify-center h-48">
      <Loader2 className="animate-spin text-gray-300" size={28} />
    </div>
  );
}
