"use client";
import { useQuery } from "@tanstack/react-query";
import { Loader2, TrendingUp, Users, CheckCircle, AlertCircle } from "lucide-react";
import { analyticsApi } from "@/lib/api";
import { STAGE_META, STAGE_ORDER } from "@/lib/types";
import { formatCurrency, getInitials, ROLE_META, cn } from "@/lib/utils";

export default function AnalyticsPage() {
  const { data: overview, isLoading: loadingOv } = useQuery({
    queryKey: ["analytics", "overview"],
    queryFn: () => analyticsApi.overview().then((r) => r.data),
  });
  const { data: team = [], isLoading: loadingTeam } = useQuery({
    queryKey: ["analytics", "team"],
    queryFn: () => analyticsApi.team().then((r) => r.data),
  });

  const isLoading = loadingOv || loadingTeam;
  const ratio = overview?.conversion_ratio ?? 0;

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Analytics</h1>
        <p className="text-sm text-gray-500 mt-0.5">Visa outcomes, team performance and client conversion.</p>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-40">
          <Loader2 className="animate-spin text-gray-300" size={24} />
        </div>
      ) : (
        <>
          {/* KPI row */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: "Conversion ratio",  value: `${ratio}%`,                           icon: TrendingUp,  color: "#16a34a", bg: "#f0fdf4" },
              { label: "Total applicants",  value: overview?.total ?? 0,                  icon: Users,       color: "#4f46e5", bg: "#eef2ff" },
              { label: "Active cases",      value: overview?.active ?? 0,                 icon: AlertCircle, color: "#d97706", bg: "#fffbeb" },
              { label: "Closed cases",      value: overview?.closed ?? 0,                 icon: CheckCircle, color: "#374151", bg: "#f3f4f6" },
            ].map((s) => (
              <div key={s.label} className="visman-card p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <div className="text-xs text-gray-500 mb-1">{s.label}</div>
                    <div className="text-2xl font-semibold text-gray-900">{s.value}</div>
                  </div>
                  <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: s.bg }}>
                    <s.icon size={17} style={{ color: s.color }} />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-5">
            {/* Active vs Closed */}
            <div className="visman-card p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Active vs Closed</h3>
              <div className="flex h-3 rounded-full overflow-hidden mb-3">
                <div style={{ width: `${100 - ratio}%`, background: "#4f46e5" }} />
                <div style={{ width: `${ratio}%`, background: "#374151" }} />
              </div>
              <div className="flex gap-4">
                {[
                  { color: "#4f46e5", label: "Active", value: overview?.active ?? 0 },
                  { color: "#374151", label: "Closed", value: overview?.closed ?? 0 },
                  { color: "#ef4444", label: "Unassigned", value: overview?.unassigned ?? 0 },
                ].map((item) => (
                  <div key={item.label} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ background: item.color }} />
                    <span className="text-xs text-gray-500">{item.label}: </span>
                    <span className="text-xs font-semibold text-gray-800">{item.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Pipeline distribution */}
            <div className="visman-card p-5">
              <h3 className="text-sm font-semibold text-gray-900 mb-4">Pipeline distribution</h3>
              {STAGE_ORDER.map((s) => {
                const meta = STAGE_META[s];
                const cnt = overview?.stage_distribution?.[s] ?? 0;
                const pct = overview?.active ? Math.round((cnt / overview.active) * 100) : 0;
                return (
                  <div key={s} className="mb-2.5">
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-xs text-gray-600">{meta.name}</span>
                      <span className="text-xs font-semibold text-gray-800">{cnt}</span>
                    </div>
                    <div className="h-1.5 bg-gray-100 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${Math.max(pct, 2)}%`, background: meta.color }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Finance summary */}
          <div className="visman-card p-5">
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Finance overview</h3>
            <div className="grid grid-cols-2 gap-4">
              <div className="p-4 bg-green-50 rounded-xl">
                <div className="text-xs text-green-700 mb-1">Total collected</div>
                <div className="text-xl font-semibold text-green-800">
                  {formatCurrency(overview?.finance?.collected ?? 0)}
                </div>
              </div>
              <div className="p-4 bg-amber-50 rounded-xl">
                <div className="text-xs text-amber-700 mb-1">Total pending</div>
                <div className="text-xl font-semibold text-amber-800">
                  {formatCurrency(overview?.finance?.pending ?? 0)}
                </div>
              </div>
            </div>
          </div>

          {/* Team performance */}
          <div className="visman-card overflow-hidden p-0">
            <div className="px-5 py-3.5 border-b border-gray-100">
              <h3 className="text-sm font-semibold text-gray-900">Team performance</h3>
            </div>
            <table className="visman-table">
              <thead>
                <tr>
                  <th>Team member</th>
                  <th>Role</th>
                  <th>Active applicants</th>
                  <th>Pending tasks</th>
                </tr>
              </thead>
              <tbody>
                {team.map((p: any) => {
                  const rm = ROLE_META[p.role as keyof typeof ROLE_META];
                  return (
                    <tr key={p.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <div
                            className="avatar w-6 h-6 text-[10px]"
                            style={{ background: rm.bg, color: rm.color, borderColor: "transparent" }}
                          >
                            {getInitials(p.full_name)}
                          </div>
                          <span className="text-xs font-medium">{p.full_name}</span>
                        </div>
                      </td>
                      <td>
                        <span className="pill text-[10px]" style={{ background: rm.bg, color: rm.color }}>
                          {rm.label}
                        </span>
                      </td>
                      <td>
                        <span className="pill-blue text-[10px]">{p.active_applicants} active</span>
                      </td>
                      <td>
                        {p.pending_tasks > 0 ? (
                          <span className="pill-amber text-[10px]">{p.pending_tasks} pending</span>
                        ) : (
                          <span className="pill-green text-[10px]">All done ✓</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  );
}
