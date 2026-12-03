// ── FINANCE PAGE ──────────────────────────────────────────────
"use client";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Download, Loader2, CheckCircle, Clock, AlertCircle, IndianRupee } from "lucide-react";
import { financeApi } from "@/lib/api";
import { formatCurrency, formatDate, cn } from "@/lib/utils";
import type { FeeRecord } from "@/lib/types";

export default function FinancePage() {
  const qc = useQueryClient();
  const { data: fees = [], isLoading } = useQuery<FeeRecord[]>({
    queryKey: ["finance"],
    queryFn: () => financeApi.list().then((r) => r.data),
  });
  const { data: summary } = useQuery({
    queryKey: ["finance", "summary"],
    queryFn: () => financeApi.summary().then((r) => r.data),
  });

  const statusStyle: Record<string, { label: string; bg: string; text: string }> = {
    paid:    { label: "✓ Paid",   bg: "bg-green-50", text: "text-green-700" },
    pending: { label: "Pending",  bg: "bg-amber-50", text: "text-amber-700" },
    overdue: { label: "Overdue",  bg: "bg-red-50",   text: "text-red-700"   },
    partial: { label: "Partial",  bg: "bg-blue-50",  text: "text-blue-700"  },
  };

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Finance</h1>
        <p className="text-sm text-gray-500 mt-0.5">Fee collection, payments and commission tracking.</p>
      </div>

      {/* Summary */}
      <div className="grid grid-cols-3 gap-4">
        {[
          { label: "Total collected", value: formatCurrency(summary?.collected ?? 0), icon: CheckCircle, color: "#16a34a", bg: "#f0fdf4" },
          { label: "Pending",         value: formatCurrency(summary?.pending ?? 0),   icon: Clock,       color: "#d97706", bg: "#fffbeb" },
          { label: "Overdue",         value: formatCurrency(summary?.overdue ?? 0),   icon: AlertCircle, color: "#dc2626", bg: "#fef2f2" },
        ].map((s) => (
          <div key={s.label} className="visman-card p-4">
            <div className="flex items-start justify-between">
              <div>
                <div className="text-xs text-gray-500 mb-1">{s.label}</div>
                <div className="text-xl font-semibold text-gray-900">{s.value}</div>
              </div>
              <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ background: s.bg }}>
                <s.icon size={17} style={{ color: s.color }} />
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Table */}
      <div className="visman-card overflow-hidden p-0">
        <div className="px-5 py-3.5 border-b border-gray-100">
          <h3 className="text-sm font-semibold text-gray-900">Payment records</h3>
        </div>
        {isLoading ? (
          <div className="flex items-center justify-center h-32">
            <Loader2 className="animate-spin text-gray-300" size={22} />
          </div>
        ) : fees.length === 0 ? (
          <div className="text-center text-xs text-gray-400 py-10">No payment records yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="visman-table">
              <thead>
                <tr>
                  <th>Applicant</th>
                  <th>Fee type</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>Due date</th>
                  <th>Paid on</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {fees.map((f) => {
                  const ss = statusStyle[f.status] ?? statusStyle.pending;
                  return (
                    <tr key={f.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <span>{(f.applicant as any)?.country?.flag_emoji || "🌐"}</span>
                          <span className="font-medium text-xs">{(f.applicant as any)?.full_name || "—"}</span>
                        </div>
                      </td>
                      <td className="text-xs capitalize text-gray-600">{f.fee_type.replace("_", " ")}</td>
                      <td className="text-xs font-semibold">{formatCurrency(f.amount, f.currency)}</td>
                      <td>
                        <span className={cn("pill text-[10px]", ss.bg, ss.text)}>{ss.label}</span>
                      </td>
                      <td className="text-xs text-gray-500">
                        {f.due_date ? formatDate(f.due_date, "dd MMM yyyy") : "—"}
                      </td>
                      <td className="text-xs text-gray-500">
                        {f.paid_on ? formatDate(f.paid_on, "dd MMM yyyy") : "—"}
                      </td>
                      <td>
                        {f.receipt_url ? (
                          <a href={f.receipt_url} target="_blank" rel="noopener noreferrer">
                            <button className="btn-secondary text-[10px] py-1 px-2 gap-1">
                              <Download size={10} /> PDF
                            </button>
                          </a>
                        ) : (
                          <span className="text-xs text-gray-300">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
