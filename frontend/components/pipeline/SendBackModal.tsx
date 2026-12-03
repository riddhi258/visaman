"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { X, AlertTriangle, Send, PlaneTakeoff } from "lucide-react";
import { applicantsApi, requestsApi } from "@/lib/api";
import { ROLE_REQUESTS } from "@/lib/types";
import type { Applicant, UserRole } from "@/lib/types";
import { cn } from "@/lib/utils";

// ── MODAL WRAPPER ──────────────────────────────────────────────
function ModalWrap({ onClose, children }: { onClose: () => void; children: React.ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-[1px]">
      <div className="bg-white rounded-2xl shadow-modal w-full max-w-sm max-h-[90vh] overflow-y-auto">
        {children}
      </div>
    </div>
  );
}

// ── SEND BACK MODAL ────────────────────────────────────────────
export function SendBackModal({
  applicant,
  onClose,
}: {
  applicant: Applicant;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const [note, setNote] = useState("");
  const [err, setErr] = useState(false);

  const mutation = useMutation({
    mutationFn: () => applicantsApi.sendBack(applicant.id, note),
    onSuccess: () => {
      toast.success("Sent back — note saved");
      qc.invalidateQueries({ queryKey: ["applicants"] });
      onClose();
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Failed"),
  });

  function submit() {
    if (!note.trim()) { setErr(true); return; }
    mutation.mutate();
  }

  return (
    <ModalWrap onClose={onClose}>
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-900">Send back for review</h2>
          <button onClick={onClose} className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-gray-500 mb-4">
          Write a reason for sending <strong>{applicant.full_name}</strong> back.
          The note is required and cannot be empty.
        </p>

        <textarea
          className={cn("textarea mb-2", err && "border-red-400 focus:ring-red-400")}
          placeholder="e.g. Bank statement insufficient — needs 6 months of transactions…"
          value={note}
          onChange={(e) => { setNote(e.target.value); setErr(false); }}
          rows={3}
        />
        {err && (
          <p className="text-xs text-red-600 mb-3 flex items-center gap-1">
            <AlertTriangle size={12} /> Note cannot be empty.
          </p>
        )}

        <div className="flex gap-2 justify-end mt-3">
          <button className="btn-secondary text-xs" onClick={onClose}>Cancel</button>
          <button
            className="btn-danger text-xs"
            onClick={submit}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Sending…" : "Send back"}
          </button>
        </div>
      </div>
    </ModalWrap>
  );
}

export default SendBackModal;

// ── REQUEST MODAL ──────────────────────────────────────────────
export function RequestModal({
  applicant,
  role,
  onClose,
}: {
  applicant: Applicant;
  role: UserRole;
  onClose: () => void;
}) {
  const [message, setMessage] = useState("");
  const [selected, setSelected] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: () =>
      requestsApi.send({
        applicant_id: applicant.id,
        request_type: selected,
        message: message.trim() || undefined,
      }),
    onSuccess: () => {
      toast.success("Request sent to applicant");
      onClose();
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Failed"),
  });

  const options = ROLE_REQUESTS[role] || [];

  return (
    <ModalWrap onClose={onClose}>
      <div className="p-5">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-gray-900">
            Send request to {applicant.full_name}
          </h2>
          <button onClick={onClose} className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <X size={16} />
          </button>
        </div>

        <div className="space-y-2 mb-4">
          {options.map((opt) => (
            <button
              key={opt.type}
              className={cn(
                "flex items-center gap-3 w-full px-3 py-2.5 rounded-xl border text-left transition-all",
                selected === opt.type
                  ? "border-brand-400 bg-brand-50"
                  : "border-gray-100 hover:bg-gray-50"
              )}
              onClick={() => setSelected(opt.type)}
            >
              <div
                className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0"
                style={{ background: opt.bg }}
              >
                <Send size={13} style={{ color: opt.color }} />
              </div>
              <span className="text-sm font-medium text-gray-800">{opt.label}</span>
            </button>
          ))}
        </div>

        {selected && (
          <textarea
            className="textarea mb-3"
            placeholder="Optional message to applicant…"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            rows={2}
          />
        )}

        <div className="flex gap-2 justify-end">
          <button className="btn-secondary text-xs" onClick={onClose}>Cancel</button>
          <button
            className="btn-primary text-xs"
            disabled={!selected || mutation.isPending}
            onClick={() => mutation.mutate()}
          >
            {mutation.isPending ? "Sending…" : "Send request"}
          </button>
        </div>
      </div>
    </ModalWrap>
  );
}

// ── CLOSE MODAL ────────────────────────────────────────────────
export function CloseModal({
  applicant,
  onClose,
}: {
  applicant: Applicant;
  onClose: () => void;
}) {
  const qc = useQueryClient();

  const mutation = useMutation({
    mutationFn: () => applicantsApi.close(applicant.id),
    onSuccess: () => {
      toast.success("Applicant closed and archived");
      qc.invalidateQueries({ queryKey: ["applicants"] });
      onClose();
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Failed"),
  });

  return (
    <ModalWrap onClose={onClose}>
      <div className="p-5">
        <div className="flex items-center gap-2 mb-3">
          <PlaneTakeoff size={18} className="text-sky-500" />
          <h2 className="text-sm font-semibold text-gray-900">Close applicant</h2>
          <button onClick={onClose} className="ml-auto p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <X size={16} />
          </button>
        </div>

        <p className="text-xs text-gray-600 mb-3">
          <strong>{applicant.full_name}</strong> has completed the Post-Visa stage.
          Closing this applicant will archive them permanently.
        </p>

        <div className="flex items-start gap-2.5 p-3 bg-red-50 border border-red-100 rounded-xl mb-4">
          <AlertTriangle size={14} className="text-red-500 flex-shrink-0 mt-0.5" />
          <p className="text-xs text-red-700">
            Owner-only action. All data — documents, notes, fees — will be permanently
            stored for history and client conversion tracking.
          </p>
        </div>

        <div className="flex gap-2 justify-end">
          <button className="btn-secondary text-xs" onClick={onClose}>Cancel</button>
          <button
            className="btn text-xs bg-gray-800 text-white hover:bg-gray-900"
            onClick={() => mutation.mutate()}
            disabled={mutation.isPending}
          >
            {mutation.isPending ? "Closing…" : "✓ Confirm & close"}
          </button>
        </div>
      </div>
    </ModalWrap>
  );
}
