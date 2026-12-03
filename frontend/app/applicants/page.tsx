"use client";
import { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { Loader2, ChevronUp, ChevronDown, ChevronsUpDown } from "lucide-react";
import { applicantsApi } from "@/lib/api";
import { STAGE_META, STAGE_ORDER, type Applicant } from "@/lib/types";
import { formatDate, getInitials, ROLE_META, STATUS_STYLES, cn } from "@/lib/utils";

type SortKey = "full_name" | "country" | "current_stage" | "stage_deadline" | "status";
type SortDir = "asc" | "desc";

export default function ApplicantsPage() {
  const [filterCountry, setFilterCountry] = useState("All");
  const [filterStage, setFilterStage] = useState("All");
  const [filterStatus, setFilterStatus] = useState("All");
  const [sortKey, setSortKey] = useState<SortKey>("full_name");
  const [sortDir, setSortDir] = useState<SortDir>("asc");
  const [search, setSearch] = useState("");

  const { data: allAps = [], isLoading } = useQuery<Applicant[]>({
    queryKey: ["applicants", "all-including-closed"],
    queryFn: () => applicantsApi.list({}).then((r) => r.data),
  });

  const countries = useMemo(
    () => ["All", ...Array.from(new Set(allAps.map((a) => a.country?.name).filter(Boolean)))],
    [allAps]
  );

  const filtered = useMemo(() => {
    let list = [...allAps];
    if (filterCountry !== "All") list = list.filter((a) => a.country?.name === filterCountry);
    if (filterStage === "Active") list = list.filter((a) => !a.closed);
    else if (filterStage === "Closed") list = list.filter((a) => a.closed);
    else if (filterStage !== "All") list = list.filter((a) => a.current_stage === filterStage);
    if (filterStatus !== "All") list = list.filter((a) => a.status === filterStatus);
    if (search.trim()) {
      const s = search.toLowerCase();
      list = list.filter(
        (a) =>
          a.full_name.toLowerCase().includes(s) ||
          a.course?.toLowerCase().includes(s) ||
          a.country?.name?.toLowerCase().includes(s)
      );
    }
    list.sort((a, b) => {
      let av: string = (a as any)[sortKey] ?? "";
      let bv: string = (b as any)[sortKey] ?? "";
      if (sortKey === "country") { av = a.country?.name ?? ""; bv = b.country?.name ?? ""; }
      return sortDir === "asc" ? av.localeCompare(bv) : bv.localeCompare(av);
    });
    return list;
  }, [allAps, filterCountry, filterStage, filterStatus, sortKey, sortDir, search]);

  function handleSort(key: SortKey) {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortKey(key); setSortDir("asc"); }
  }

  function SortIcon({ k }: { k: SortKey }) {
    if (sortKey !== k) return <ChevronsUpDown size={12} className="opacity-40" />;
    return sortDir === "asc" ? <ChevronUp size={12} /> : <ChevronDown size={12} />;
  }

  const active = allAps.filter((a) => !a.closed).length;
  const closed = allAps.filter((a) => a.closed).length;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Applicants</h1>
          <p className="text-xs text-gray-500 mt-0.5">
            Total: {allAps.length} · Active: {active} · Closed: {closed}
          </p>
        </div>
        <input
          className="input w-52"
          placeholder="Search applicants…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </div>

      {/* Filters */}
      <div className="flex gap-3 flex-wrap items-center">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-500">Country:</span>
          <div className="flex gap-1 flex-wrap">
            {countries.slice(0, 8).map((c) => (
              <button
                key={c}
                onClick={() => setFilterCountry(c)}
                className={cn("sort-btn", filterCountry === c && "active")}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>
      <div className="flex gap-3 flex-wrap items-center">
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-500">Status:</span>
          <div className="flex gap-1">
            {["All", "Active", "Closed"].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStage(s)}
                className={cn("sort-btn", filterStage === s && "active")}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-gray-500">Stage:</span>
          <div className="flex gap-1 flex-wrap">
            {["All", ...STAGE_ORDER].map((s) => (
              <button
                key={s}
                onClick={() => setFilterStage(s)}
                className={cn("sort-btn", filterStage === s && "active")}
              >
                {s === "All" ? "All" : STAGE_META[s as keyof typeof STAGE_META]?.short}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Table */}
      {isLoading ? (
        <div className="flex items-center justify-center h-40">
          <Loader2 className="animate-spin text-gray-300" size={24} />
        </div>
      ) : (
        <div className="visman-card overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="visman-table">
              <thead>
                <tr>
                  <th onClick={() => handleSort("full_name")} className="cursor-pointer">
                    <div className="flex items-center gap-1">Applicant <SortIcon k="full_name" /></div>
                  </th>
                  <th onClick={() => handleSort("country")} className="cursor-pointer">
                    <div className="flex items-center gap-1">Country <SortIcon k="country" /></div>
                  </th>
                  <th>Course</th>
                  <th onClick={() => handleSort("current_stage")} className="cursor-pointer">
                    <div className="flex items-center gap-1">Stage <SortIcon k="current_stage" /></div>
                  </th>
                  <th>Assigned to</th>
                  <th>Notes</th>
                  <th onClick={() => handleSort("stage_deadline")} className="cursor-pointer">
                    <div className="flex items-center gap-1">Stage DL <SortIcon k="stage_deadline" /></div>
                  </th>
                  <th>App DL</th>
                  <th onClick={() => handleSort("status")} className="cursor-pointer">
                    <div className="flex items-center gap-1">Status <SortIcon k="status" /></div>
                  </th>
                </tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center text-gray-400 py-10 text-xs">
                      No applicants match this filter.
                    </td>
                  </tr>
                ) : (
                  filtered.map((ap) => {
                    const meta = STAGE_META[ap.current_stage];
                    const ss = STATUS_STYLES[ap.status];
                    const rm = ap.assignee ? ROLE_META[ap.assignee.role] : null;
                    return (
                      <tr key={ap.id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="text-base leading-none">{ap.country?.flag_emoji || "🌐"}</span>
                            <div>
                              <div className="font-medium text-gray-900 text-xs">{ap.full_name}</div>
                              <div className="text-[10px] text-gray-400">{ap.email || "—"}</div>
                            </div>
                          </div>
                        </td>
                        <td className="text-xs">{ap.country?.name || "—"}</td>
                        <td className="text-xs text-gray-600 max-w-[100px] truncate">{ap.course || "—"}</td>
                        <td>
                          {ap.closed ? (
                            <span className="pill-gray text-[10px]">✓ Closed</span>
                          ) : (
                            <span className="pill text-[10px]" style={{ background: meta.bg, color: meta.color }}>
                              {meta.short}
                            </span>
                          )}
                        </td>
                        <td>
                          {ap.assignee && rm ? (
                            <div className="flex items-center gap-1.5">
                              <div
                                className="avatar w-5 h-5 text-[9px]"
                                style={{ background: rm.bg, color: rm.color, borderColor: "transparent" }}
                              >
                                {getInitials(ap.assignee.full_name)}
                              </div>
                              <span className="text-xs text-gray-700">{ap.assignee.full_name}</span>
                            </div>
                          ) : (
                            <span className="pill-amber text-[10px]">Unassigned</span>
                          )}
                        </td>
                        <td>
                          <span className="pill-blue text-[10px]">—</span>
                        </td>
                        <td>
                          {ap.stage_deadline ? (
                            <span className="deadline-stage text-[10px]">
                              {formatDate(ap.stage_deadline, "dd MMM")}
                            </span>
                          ) : "—"}
                        </td>
                        <td>
                          {ap.app_deadline ? (
                            <span className="deadline-app text-[10px]">
                              {formatDate(ap.app_deadline, "dd MMM")}
                            </span>
                          ) : "—"}
                        </td>
                        <td>
                          {ap.closed ? (
                            <div>
                              <span className="pill-gray text-[10px]">Closed</span>
                              {ap.closed_on && (
                                <div className="text-[10px] text-green-600 mt-0.5">
                                  ✓ {formatDate(ap.closed_on)}
                                </div>
                              )}
                            </div>
                          ) : (
                            <span className={cn("pill text-[10px]", ss.bg, ss.text)}>{ss.label}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
