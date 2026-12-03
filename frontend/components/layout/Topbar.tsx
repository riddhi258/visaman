"use client";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Bell, Search, X, Loader2, ChevronsUpDown } from "lucide-react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { notifsApi, applicantsApi } from "@/lib/api";
import { useAuthStore } from "@/lib/store";
import { STAGE_META, type Applicant, type Notification } from "@/lib/types";
import { getInitials, ROLE_META, formatDate, cn } from "@/lib/utils";

export default function Topbar() {
  const profile = useAuthStore((s) => s.profile);
  const router = useRouter();
  const qc = useQueryClient();

  // ── Search ────────────────────────────────────────────────────
  const [query, setQuery] = useState("");
  const [showResults, setShowResults] = useState(false);
  const [sortBy, setSortBy] = useState<"name" | "country" | "course" | "stage">("name");
  const searchRef = useRef<HTMLDivElement>(null);

  // ── Notifications ─────────────────────────────────────────────
  const [showNotifs, setShowNotifs] = useState(false);

  const { data: notifs = [] } = useQuery<Notification[]>({
    queryKey: ["notifications"],
    queryFn: () => notifsApi.list().then((r) => r.data),
    refetchInterval: 30_000,
    enabled: !!profile,
  });

  const markAll = useMutation({
    mutationFn: () => notifsApi.markAllRead(),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["notifications"] }),
  });

  // ── Load all applicants for search ───────────────────────────
  const { data: allApplicants = [], isLoading: searching } = useQuery<Applicant[]>({
    queryKey: ["applicants-search"],
    queryFn: () => applicantsApi.list({}).then((r) => r.data),
    enabled: !!profile,
    staleTime: 60_000,
  });

  // Filter + sort results
  const results = (() => {
    if (!query.trim()) return [];
    const q = query.toLowerCase();
    let list = allApplicants.filter(
      (a) =>
        a.full_name.toLowerCase().includes(q) ||
        a.country?.name?.toLowerCase().includes(q) ||
        a.course?.toLowerCase().includes(q) ||
        a.university?.toLowerCase().includes(q) ||
        a.email?.toLowerCase().includes(q)
    );
    list.sort((a, b) => {
      if (sortBy === "name")    return a.full_name.localeCompare(b.full_name);
      if (sortBy === "country") return (a.country?.name || "").localeCompare(b.country?.name || "");
      if (sortBy === "course")  return (a.course || "").localeCompare(b.course || "");
      if (sortBy === "stage")   return a.current_stage.localeCompare(b.current_stage);
      return 0;
    });
    return list.slice(0, 8);
  })();

  // Close on outside click
  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setShowResults(false);
      }
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  // Close on Escape
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") { setQuery(""); setShowResults(false); }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  function handleResultClick() {
    setQuery("");
    setShowResults(false);
    router.push("/applicants");
  }

  const unread = notifs.filter((n) => !n.is_read).length;
  const roleMeta = profile ? ROLE_META[profile.role] : null;

  return (
    <header className="h-14 bg-white border-b border-gray-100 flex items-center gap-3 px-5 flex-shrink-0 relative z-20">

      {/* ── Search bar ─────────────────────────────────────────── */}
      <div ref={searchRef} className="relative w-full max-w-md">
        <Search
          size={14}
          className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none z-10"
        />
        <input
          className="w-full pl-9 pr-8 py-1.5 text-sm bg-gray-50 border border-gray-100 rounded-xl focus:outline-none focus:ring-2 focus:ring-brand-500 focus:bg-white transition-all placeholder:text-gray-400"
          placeholder="Search applicants by name, country or course…"
          value={query}
          onChange={(e) => { setQuery(e.target.value); setShowResults(true); }}
          onFocus={() => { if (query) setShowResults(true); }}
        />
        {query && (
          <button
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
            onClick={() => { setQuery(""); setShowResults(false); }}
          >
            <X size={13} />
          </button>
        )}

        {/* Results dropdown */}
        {showResults && query.trim() && (
          <div className="absolute top-full left-0 right-0 mt-1.5 bg-white border border-gray-100 rounded-xl shadow-dropdown overflow-hidden">

            {/* Sort pills */}
            <div className="flex items-center gap-1.5 px-3 py-2 border-b border-gray-50 bg-gray-50/50">
              <span className="text-[10px] text-gray-400 font-semibold uppercase tracking-wide mr-0.5">
                Sort:
              </span>
              {(["name", "country", "course", "stage"] as const).map((s) => (
                <button
                  key={s}
                  onClick={() => setSortBy(s)}
                  className={cn(
                    "px-2.5 py-0.5 rounded-full text-[10px] font-medium capitalize transition-colors",
                    sortBy === s
                      ? "bg-brand-600 text-white"
                      : "bg-white border border-gray-200 text-gray-500 hover:bg-gray-100"
                  )}
                >
                  {s}
                </button>
              ))}
              <span className="ml-auto text-[10px] text-gray-400 flex-shrink-0">
                {searching ? "Searching…" : `${results.length} found`}
              </span>
            </div>

            {/* Result rows */}
            {searching ? (
              <div className="flex items-center justify-center py-6">
                <Loader2 size={18} className="animate-spin text-gray-300" />
              </div>
            ) : results.length === 0 ? (
              <div className="px-4 py-6 text-center">
                <p className="text-sm text-gray-500">
                  No applicants found for &ldquo;{query}&rdquo;
                </p>
                <p className="text-xs text-gray-400 mt-1">
                  Try searching by name, country or course.
                </p>
              </div>
            ) : (
              <div className="max-h-64 overflow-y-auto">
                {results.map((ap) => {
                  const meta = STAGE_META[ap.current_stage];
                  return (
                    <button
                      key={ap.id}
                      className="flex items-center gap-3 w-full px-4 py-2.5 hover:bg-gray-50 transition-colors text-left border-b border-gray-50 last:border-0"
                      onClick={handleResultClick}
                    >
                      <span className="text-xl leading-none flex-shrink-0">
                        {ap.country?.flag_emoji || "🌐"}
                      </span>
                      <div className="flex-1 min-w-0">
                        <div className="text-sm font-semibold text-gray-900 truncate">
                          {ap.full_name}
                        </div>
                        <div className="text-xs text-gray-400 truncate">
                          {[ap.country?.name, ap.course, ap.university]
                            .filter(Boolean)
                            .join(" · ")}
                        </div>
                      </div>
                      <div className="flex flex-col items-end gap-1 flex-shrink-0">
                        <span
                          className="pill text-[10px]"
                          style={{ background: meta.bg, color: meta.color }}
                        >
                          {meta.short}
                        </span>
                        {ap.closed && (
                          <span className="pill-gray text-[10px]">Closed</span>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {/* Footer link */}
            <div className="px-4 py-2 border-t border-gray-100 bg-gray-50/50 flex items-center justify-between">
              <span className="text-[10px] text-gray-400">
                Showing top {results.length} results
              </span>
              <button
                className="text-xs text-brand-600 hover:text-brand-700 font-medium"
                onClick={() => {
                  setShowResults(false);
                  router.push("/applicants");
                }}
              >
                View full directory →
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="flex-1" />

      {/* ── Notifications ─────────────────────────────────────── */}
      <div className="relative">
        <button
          className="relative p-2 rounded-xl text-gray-500 hover:bg-gray-100 transition-colors"
          onClick={() => { setShowNotifs((p) => !p); setShowResults(false); }}
          aria-label="Notifications"
        >
          <Bell size={18} />
          {unread > 0 && (
            <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-red-500 rounded-full border-2 border-white" />
          )}
        </button>

        {showNotifs && (
          <>
            <div className="fixed inset-0 z-30" onClick={() => setShowNotifs(false)} />
            <div className="absolute right-0 top-11 w-80 bg-white border border-gray-100 rounded-xl shadow-dropdown z-40 overflow-hidden">
              <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
                <span className="text-sm font-semibold text-gray-900">
                  Notifications {unread > 0 && (
                    <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-red-500 text-white text-[10px]">
                      {unread}
                    </span>
                  )}
                </span>
                {unread > 0 && (
                  <button
                    className="text-xs text-brand-600 hover:text-brand-700"
                    onClick={() => markAll.mutate()}
                  >
                    Mark all read
                  </button>
                )}
              </div>
              <div className="max-h-80 overflow-y-auto">
                {notifs.length === 0 ? (
                  <div className="px-4 py-8 text-center text-sm text-gray-400">
                    No notifications yet.
                  </div>
                ) : (
                  notifs.slice(0, 20).map((n) => (
                    <div
                      key={n.id}
                      className={cn(
                        "px-4 py-3 border-b border-gray-50 last:border-0",
                        !n.is_read && "bg-brand-50/40"
                      )}
                    >
                      {!n.is_read && (
                        <div className="w-1.5 h-1.5 rounded-full bg-brand-500 mb-1" />
                      )}
                      <div className="text-xs font-semibold text-gray-900">{n.title}</div>
                      {n.body && (
                        <div className="text-xs text-gray-500 mt-0.5 line-clamp-2">{n.body}</div>
                      )}
                      <div className="text-[10px] text-gray-400 mt-1">
                        {formatDate(n.created_at, "dd MMM, HH:mm")}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* ── User avatar ───────────────────────────────────────── */}
      {profile && roleMeta && (
        <div className="flex items-center gap-2.5">
          <div
            className="avatar w-8 h-8 text-xs flex-shrink-0"
            style={{
              background: roleMeta.bg,
              color: roleMeta.color,
              borderColor: roleMeta.color + "44",
            }}
          >
            {getInitials(profile.full_name)}
          </div>
          <div className="hidden sm:block">
            <div className="text-xs font-semibold text-gray-900 leading-none">
              {profile.full_name}
            </div>
            <div className="text-[10px] text-gray-400 mt-0.5">{roleMeta.label}</div>
          </div>
        </div>
      )}
    </header>
  );
}
