"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  FileText, BookOpen, ScrollText, Zap,
  Calendar, Flag, CheckCircle, Upload, Download,
  Loader2, Send, ArrowLeft, ArrowRight,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { applicantsApi, notesApi, documentsApi } from "@/lib/api";
import { STAGE_META, STAGE_ORDER, ROLE_REQUESTS } from "@/lib/types";
import type { Applicant, Note, ApplicantDocument, StageHistory } from "@/lib/types";
import { getInitials, ROLE_META, DOC_STATUS_STYLES, formatDate, cn } from "@/lib/utils";
import { SendBackModal, RequestModal } from "@/components/pipeline/SendBackModal";

type Tab = "overview" | "journey" | "notes" | "documents" | "actions";

export default function MyApplicantsPage() {
  const profile = useAuthStore((s) => s.profile);
  const [selId, setSelId] = useState<string | null>(null);
  const [tab, setTab] = useState<Tab>("overview");

  const { data: allAps = [], isLoading } = useQuery<Applicant[]>({
    queryKey: ["applicants", "mine"],
    queryFn: () =>
      applicantsApi.list({ closed: false }).then((r) =>
        r.data.filter((a: Applicant) => a.stage_assignee_id === profile?.id)
      ),
    enabled: !!profile,
  });

  const mine = allAps;
  const selectedAp = mine.find((a) => a.id === selId) ?? (mine.length > 0 ? mine[0] : null);

  if (!profile) return null;

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <Loader2 className="animate-spin text-gray-400" size={24} />
      </div>
    );
  }

  if (mine.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-64 text-center">
        <div className="w-12 h-12 bg-gray-100 rounded-xl flex items-center justify-center mb-3">
          <BookOpen size={20} className="text-gray-400" />
        </div>
        <p className="text-sm font-medium text-gray-700">No applicants assigned yet</p>
        <p className="text-xs text-gray-400 mt-1">
          Pick up applicants from the <strong>Incoming queue</strong>.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full -m-5 bg-white rounded-2xl shadow-card overflow-hidden border border-gray-100">
      {/* Left list */}
      <div className="w-48 flex-shrink-0 border-r border-gray-100 flex flex-col">
        <div className="px-3 pt-4 pb-2">
          <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">
            My applicants ({mine.length})
          </div>
        </div>
        <div className="flex-1 overflow-y-auto px-2 pb-2">
          {mine.map((ap) => {
            const meta = STAGE_META[ap.current_stage];
            const isSel = ap.id === (selectedAp?.id);
            return (
              <button
                key={ap.id}
                className={cn(
                  "flex items-center gap-2 w-full px-2 py-2.5 rounded-xl mb-1 text-left border transition-all",
                  isSel
                    ? "bg-brand-50 border-brand-200"
                    : "border-transparent hover:bg-gray-50"
                )}
                onClick={() => { setSelId(ap.id); setTab("overview"); }}
              >
                <span className="text-lg leading-none flex-shrink-0">{ap.country?.flag_emoji || "🌐"}</span>
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-gray-900 truncate">{ap.full_name}</div>
                  <div className="text-[10px] text-gray-400 truncate">{ap.country?.name}</div>
                  <span
                    className="pill text-[10px] mt-1"
                    style={{ background: meta.bg, color: meta.color }}
                  >
                    {meta.short}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Right detail */}
      {selectedAp ? (
        <ApplicantDetail
          applicant={selectedAp}
          tab={tab}
          setTab={setTab}
          profileRole={profile.role}
          profileId={profile.id}
        />
      ) : (
        <div className="flex-1 flex items-center justify-center text-gray-400 text-sm">
          Select an applicant
        </div>
      )}
    </div>
  );
}

// ── Applicant Detail Panel ──────────────────────────────────────
function ApplicantDetail({
  applicant: ap,
  tab,
  setTab,
  profileRole,
  profileId,
}: {
  applicant: Applicant;
  tab: Tab;
  setTab: (t: Tab) => void;
  profileRole: string;
  profileId: string;
}) {
  const qc = useQueryClient();
  const [noteText, setNoteText] = useState("");
  const [backModal, setBackModal] = useState(false);
  const [reqModal, setReqModal] = useState(false);
  const meta = STAGE_META[ap.current_stage];

  const { data: notes = [] } = useQuery<Note[]>({
    queryKey: ["notes", ap.id],
    queryFn: () => notesApi.list(ap.id).then((r) => r.data),
    enabled: tab === "notes",
  });

  const { data: docs = [] } = useQuery<ApplicantDocument[]>({
    queryKey: ["documents", ap.id],
    queryFn: () => documentsApi.list(ap.id).then((r) => r.data),
    enabled: tab === "documents",
  });

  const { data: journey = [] } = useQuery<StageHistory[]>({
    queryKey: ["journey", ap.id],
    queryFn: () => applicantsApi.journey(ap.id).then((r) => r.data),
    enabled: tab === "journey",
  });

  const saveNote = useMutation({
    mutationFn: () => notesApi.create(ap.id, noteText),
    onSuccess: () => {
      toast.success("Note saved");
      setNoteText("");
      qc.invalidateQueries({ queryKey: ["notes", ap.id] });
    },
  });

  const verifyDoc = useMutation({
    mutationFn: (id: string) => documentsApi.verify(id),
    onSuccess: () => { toast.success("Document verified"); qc.invalidateQueries({ queryKey: ["documents", ap.id] }); },
  });

  const forwardMutation = useMutation({
    mutationFn: () => applicantsApi.forward(ap.id),
    onSuccess: () => { toast.success("Moved forward"); qc.invalidateQueries({ queryKey: ["applicants"] }); },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Failed"),
  });

  const tabs: { id: Tab; label: string }[] = [
    { id: "overview",   label: "Overview" },
    { id: "journey",    label: "Journey" },
    { id: "notes",      label: `Notes (${notes.length})` },
    { id: "documents",  label: "Documents" },
    { id: "actions",    label: "Actions" },
  ];

  const stageIdx = STAGE_ORDER.indexOf(ap.current_stage);

  return (
    <div className="flex-1 flex flex-col overflow-hidden">
      {/* Header */}
      <div className="px-5 pt-4 pb-0 border-b border-gray-100">
        <div className="flex items-center gap-3 pb-3">
          <span className="text-3xl">{ap.country?.flag_emoji || "🌐"}</span>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-gray-900">{ap.full_name}</h2>
            <p className="text-xs text-gray-500">{ap.country?.name} · {ap.course}</p>
          </div>
          <div className="flex items-center gap-2 flex-wrap justify-end">
            <span className="pill text-xs" style={{ background: meta.bg, color: meta.color }}>
              {meta.name}
            </span>
            {ap.stage_deadline && (
              <span className="deadline-stage text-xs flex items-center gap-1">
                <Calendar size={10} /> {formatDate(ap.stage_deadline, "dd MMM")}
              </span>
            )}
            {ap.app_deadline && (
              <span className="deadline-app text-xs flex items-center gap-1">
                <Flag size={10} /> {formatDate(ap.app_deadline, "dd MMM")}
              </span>
            )}
          </div>
        </div>
        {/* Tabs */}
        <div className="flex gap-0">
          {tabs.map((t) => (
            <button
              key={t.id}
              className={cn("ws-tab text-xs", tab === t.id && "active")}
              onClick={() => setTab(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Body */}
      <div className="flex-1 overflow-y-auto p-5">
        {/* ── OVERVIEW ── */}
        {tab === "overview" && (
          <div className="grid grid-cols-2 gap-4">
            <div className="visman-card p-4">
              <div className="stitle mb-3 text-xs font-semibold text-gray-400 uppercase tracking-wide">
                Application details
              </div>
              {[
                ["Country", `${ap.country?.flag_emoji} ${ap.country?.name}`],
                ["Course", ap.course || "—"],
                ["University", ap.university || "—"],
                ["Status", ap.status],
                ["Added", formatDate(ap.created_at)],
              ].map(([l, v]) => (
                <div key={l} className="flex justify-between py-1.5 border-b border-gray-50 last:border-0">
                  <span className="text-xs text-gray-500">{l}</span>
                  <span className="text-xs font-medium text-gray-900">{v}</span>
                </div>
              ))}
            </div>
            <div className="visman-card p-4">
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                Progress
              </div>
              <div className="text-sm font-semibold text-gray-900 mb-1">{meta.name}</div>
              <div className="text-xs text-gray-400 mb-3">
                Stage {stageIdx + 1} of {STAGE_ORDER.length} · {Math.round(((stageIdx + 1) / STAGE_ORDER.length) * 100)}% complete
              </div>
              <div className="flex gap-1 mb-3">
                {STAGE_ORDER.map((s, i) => (
                  <div
                    key={s}
                    className="flex-1 h-1.5 rounded-full"
                    style={{
                      background: i <= stageIdx ? STAGE_META[s].color : "#e5e7eb",
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}

        {/* ── JOURNEY ── */}
        {tab === "journey" && (
          <div>
            <p className="text-xs text-gray-400 mb-4">
              Complete journey from Lead Generation to Post-Visa — every stage and handler.
            </p>
            {STAGE_ORDER.map((s, i) => {
              const stageMeta = STAGE_META[s];
              const hist = journey.find((h) => h.stage === s);
              const done = i < stageIdx;
              const current = i === stageIdx;
              const Icon = () => (
                <div
                  className="w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0 border-2"
                  style={{
                    background: done ? stageMeta.color : current ? stageMeta.bg : "#f3f4f6",
                    borderColor: done || current ? stageMeta.color : "#e5e7eb",
                  }}
                >
                  {done ? (
                    <CheckCircle size={13} color="#fff" />
                  ) : (
                    <span className="text-[10px] font-medium" style={{ color: current ? stageMeta.color : "#9ca3af" }}>
                      {i + 1}
                    </span>
                  )}
                </div>
              );

              return (
                <div key={s} className="flex gap-3 mb-4 relative">
                  {i < STAGE_ORDER.length - 1 && (
                    <div className="absolute left-3.5 top-7 bottom-0 w-px bg-gray-100" />
                  )}
                  <Icon />
                  <div className="flex-1 pb-2">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-sm font-medium text-gray-900">{stageMeta.name}</span>
                      {done && (
                        <span className="pill-green text-[10px]">
                          Done · {hist?.completed_at ? formatDate(hist.completed_at, "dd MMM") : ""}
                        </span>
                      )}
                      {current && (
                        <span className="pill text-[10px]" style={{ background: stageMeta.bg, color: stageMeta.color }}>
                          In progress
                        </span>
                      )}
                      {!done && !current && (
                        <span className="text-[10px] text-gray-400">Pending</span>
                      )}
                    </div>
                    {hist?.handler && (
                      <div className="flex items-center gap-1.5 text-xs text-gray-500">
                        <div
                          className="avatar w-4 h-4 text-[8px]"
                          style={{
                            background: ROLE_META[hist.handler.role as any]?.bg || "#f3f4f6",
                            color: ROLE_META[hist.handler.role as any]?.color || "#6b7280",
                            borderColor: "transparent",
                          }}
                        >
                          {getInitials(hist.handler.full_name)}
                        </div>
                        {hist.handler.full_name}
                      </div>
                    )}
                    {!hist?.handler && (current || done) && (
                      <span className="text-[10px] text-amber-600">⏳ Unassigned</span>
                    )}
                    {hist?.note && (
                      <div className="mt-1 text-xs text-red-600 bg-red-50 rounded-lg px-2 py-1">
                        ↩ {hist.note}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ── NOTES ── */}
        {tab === "notes" && (
          <div>
            {notes.length === 0 && (
              <p className="text-xs text-gray-400 text-center py-6">
                No notes yet. Add the first note below.
              </p>
            )}
            {notes.map((n) => (
              <div key={n.id} className="note-card">
                <div className="flex items-center gap-2 mb-2">
                  <div
                    className="avatar w-5 h-5 text-[9px]"
                    style={{
                      background: n.author ? ROLE_META[n.author.role]?.bg : "#f3f4f6",
                      color: n.author ? ROLE_META[n.author.role]?.color : "#6b7280",
                      borderColor: "transparent",
                    }}
                  >
                    {n.author ? getInitials(n.author.full_name) : "?"}
                  </div>
                  <div>
                    <div className="text-xs font-medium text-gray-800">
                      {n.author?.full_name || "Unknown"}
                    </div>
                    <div className="text-[10px] text-gray-400">
                      {formatDate(n.created_at, "dd MMM, HH:mm")}
                    </div>
                  </div>
                  {n.is_system && (
                    <span className="pill-gray text-[10px] ml-auto">System</span>
                  )}
                </div>
                <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-wrap">
                  {n.content}
                </p>
              </div>
            ))}

            {/* Add note */}
            <div className="mt-4">
              <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">
                Add note
              </div>
              <textarea
                className="textarea mb-2"
                placeholder="Write a note — observations, follow-ups, reminders…"
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                rows={3}
              />
              <div className="flex justify-end">
                <button
                  className="btn-primary text-xs"
                  disabled={!noteText.trim() || saveNote.isPending}
                  onClick={() => saveNote.mutate()}
                >
                  {saveNote.isPending ? "Saving…" : "Save note"}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── DOCUMENTS ── */}
        {tab === "documents" && (
          <div className="visman-card overflow-hidden p-0">
            {docs.length === 0 ? (
              <p className="text-xs text-gray-400 text-center py-8">No documents yet.</p>
            ) : (
              docs.map((doc) => {
                const ds = DOC_STATUS_STYLES[doc.status];
                const canUpload = ["doc_officer", "student", "owner"].includes(profileRole);
                const canVerify = ["doc_officer", "owner"].includes(profileRole);
                return (
                  <div key={doc.id} className="flex items-center gap-3 px-4 py-3 border-b border-gray-50 last:border-0">
                    <div
                      className="w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0"
                      style={{
                        background: doc.status !== "pending" ? "#eff6ff" : "#f9fafb",
                      }}
                    >
                      <FileText
                        size={14}
                        color={doc.status !== "pending" ? "#2563eb" : "#9ca3af"}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium text-gray-900 truncate">{doc.name}</div>
                      <div className="text-[10px] text-gray-400">
                        {doc.is_required ? "Required" : "Optional"}
                      </div>
                    </div>
                    <div className="flex items-center gap-1.5 flex-wrap justify-end">
                      <span className={cn("pill text-[10px]", ds.bg, ds.text)}>{ds.label}</span>
                      {canUpload && doc.status === "pending" && (
                        <button className="btn-secondary text-[10px] py-1 px-2 gap-1">
                          <Upload size={10} /> Upload
                        </button>
                      )}
                      {canVerify && doc.status === "uploaded" && (
                        <button
                          className="btn text-[10px] py-1 px-2 bg-green-50 text-green-700 border border-green-200 hover:bg-green-100 gap-1"
                          onClick={() => verifyDoc.mutate(doc.id)}
                        >
                          Verify ✓
                        </button>
                      )}
                      {doc.file_url && (
                        <a href={doc.file_url} target="_blank" rel="noopener noreferrer">
                          <button className="btn-secondary text-[10px] py-1 px-2">
                            <Download size={10} />
                          </button>
                        </a>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* ── ACTIONS ── */}
        {tab === "actions" && (
          <div>
            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
              Send request to applicant
            </div>
            {(ROLE_REQUESTS[profileRole as keyof typeof ROLE_REQUESTS] || []).map((opt) => (
              <button
                key={opt.type}
                className="flex items-center gap-3 w-full px-3 py-2.5 rounded-xl border border-gray-100 hover:bg-gray-50 mb-2 text-left"
                onClick={() => setReqModal(true)}
              >
                <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: opt.bg }}>
                  <Send size={12} style={{ color: opt.color }} />
                </div>
                <span className="text-sm font-medium text-gray-800">{opt.label}</span>
              </button>
            ))}

            <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3 mt-5">
              Move applicant
            </div>
            <div className="flex gap-2 flex-wrap">
              {stageIdx > 0 && (
                <button
                  className="btn-danger text-xs gap-1"
                  onClick={() => setBackModal(true)}
                >
                  <ArrowLeft size={13} /> Send back
                </button>
              )}
              {stageIdx < STAGE_ORDER.length - 1 && (
                <button
                  className="btn text-xs bg-green-600 text-white hover:bg-green-700 gap-1"
                  onClick={() => forwardMutation.mutate()}
                  disabled={forwardMutation.isPending}
                >
                  <ArrowRight size={13} /> Move forward
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      {backModal && (
        <SendBackModal applicant={ap} onClose={() => setBackModal(false)} />
      )}
      {reqModal && (
        <RequestModal applicant={ap} role={profileRole as any} onClose={() => setReqModal(false)} />
      )}
    </div>
  );
}
