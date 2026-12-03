"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Plus, X, Loader2, Calendar, Flag } from "lucide-react";
import { applicantsApi, countriesApi } from "@/lib/api";
import { STAGE_META, type Applicant, type Country } from "@/lib/types";
import { formatDate, getInitials, ROLE_META, STATUS_STYLES, cn } from "@/lib/utils";

export default function LeadsPage() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({
    full_name: "", email: "", phone: "",
    country_id: "", course: "", university: "",
    stage_deadline: "", app_deadline: "", lead_source: "",
  });

  const { data: applicants = [], isLoading } = useQuery<Applicant[]>({
    queryKey: ["applicants", "leads"],
    queryFn: () => applicantsApi.list({ closed: false }).then((r) => r.data),
  });

  const { data: countries = [] } = useQuery<Country[]>({
    queryKey: ["countries"],
    queryFn: () => countriesApi.list().then((r) => r.data),
  });

  const createMutation = useMutation({
    mutationFn: () => applicantsApi.create({
      ...form,
      country_id: form.country_id || undefined,
      stage_deadline: form.stage_deadline || undefined,
      app_deadline: form.app_deadline || undefined,
      lead_source: form.lead_source || undefined,
    }),
    onSuccess: () => {
      toast.success("Lead added successfully");
      qc.invalidateQueries({ queryKey: ["applicants"] });
      setShowModal(false);
      setForm({ full_name:"", email:"", phone:"", country_id:"", course:"", university:"", stage_deadline:"", app_deadline:"", lead_source:"" });
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Failed to create lead"),
  });

  function submit() {
    if (!form.full_name.trim()) { toast.error("Applicant name is required"); return; }
    createMutation.mutate();
  }

  const field = (label: string, key: keyof typeof form, opts?: { type?: string; placeholder?: string }) => (
    <div>
      <label className="block text-xs font-medium text-gray-600 mb-1.5">{label}</label>
      <input
        type={opts?.type || "text"}
        className="input"
        placeholder={opts?.placeholder || ""}
        value={form[key]}
        onChange={(e) => setForm((f) => ({ ...f, [key]: e.target.value }))}
      />
    </div>
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Leads</h1>
          <p className="text-sm text-gray-500 mt-0.5">All active applicants and leads in the system.</p>
        </div>
        <button className="btn-primary gap-2" onClick={() => setShowModal(true)}>
          <Plus size={15} /> Add lead
        </button>
      </div>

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
                  <th>Applicant</th>
                  <th>Country</th>
                  <th>Course</th>
                  <th>Stage</th>
                  <th>Assigned to</th>
                  <th>Stage DL</th>
                  <th>App DL</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {applicants.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center text-gray-400 py-10 text-xs">
                      No leads yet. Add the first one.
                    </td>
                  </tr>
                ) : (
                  applicants.map((ap) => {
                    const meta = STAGE_META[ap.current_stage];
                    const ss = STATUS_STYLES[ap.status];
                    const rm = ap.assignee ? ROLE_META[ap.assignee.role] : null;
                    return (
                      <tr key={ap.id}>
                        <td>
                          <div className="flex items-center gap-2">
                            <span className="text-base leading-none">{ap.country?.flag_emoji || "🌐"}</span>
                            <div>
                              <div className="font-semibold text-xs text-gray-900">{ap.full_name}</div>
                              <div className="text-[10px] text-gray-400">{ap.email || ap.phone || "—"}</div>
                            </div>
                          </div>
                        </td>
                        <td className="text-xs text-gray-600">{ap.country?.name || "—"}</td>
                        <td className="text-xs text-gray-600 max-w-[100px] truncate">{ap.course || "—"}</td>
                        <td>
                          <span className="pill text-[10px]" style={{ background: meta.bg, color: meta.color }}>
                            {meta.short}
                          </span>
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
                          {ap.stage_deadline ? (
                            <span className="deadline-stage text-[10px] flex items-center gap-1">
                              <Calendar size={9} /> {formatDate(ap.stage_deadline, "dd MMM")}
                            </span>
                          ) : "—"}
                        </td>
                        <td>
                          {ap.app_deadline ? (
                            <span className="deadline-app text-[10px] flex items-center gap-1">
                              <Flag size={9} /> {formatDate(ap.app_deadline, "dd MMM")}
                            </span>
                          ) : "—"}
                        </td>
                        <td>
                          <span className={cn("pill text-[10px]", ss.bg, ss.text)}>{ss.label}</span>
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

      {/* Add lead modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-modal w-full max-w-lg max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white px-6 py-4 border-b border-gray-100 flex items-center justify-between z-10">
              <h2 className="text-sm font-semibold text-gray-900">Add new lead</h2>
              <button onClick={() => setShowModal(false)} className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                {field("Full name *", "full_name", { placeholder: "Arjun Patel" })}
                {field("Email", "email", { type: "email", placeholder: "arjun@email.com" })}
                {field("Phone", "phone", { placeholder: "+91 98765 43210" })}

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Country</label>
                  <select
                    className="input"
                    value={form.country_id}
                    onChange={(e) => setForm((f) => ({ ...f, country_id: e.target.value }))}
                  >
                    <option value="">Select country</option>
                    {countries.map((c) => (
                      <option key={c.id} value={c.id}>{c.flag_emoji} {c.name}</option>
                    ))}
                  </select>
                </div>

                {field("Course", "course", { placeholder: "Computer Science" })}
                {field("University", "university", { placeholder: "University of Toronto" })}
                {field("Stage deadline", "stage_deadline", { type: "date" })}
                {field("Application deadline", "app_deadline", { type: "date" })}

                <div>
                  <label className="block text-xs font-medium text-gray-600 mb-1.5">Lead source</label>
                  <select
                    className="input"
                    value={form.lead_source}
                    onChange={(e) => setForm((f) => ({ ...f, lead_source: e.target.value }))}
                  >
                    <option value="">Select source</option>
                    <option value="walk-in">Walk-in</option>
                    <option value="referral">Referral</option>
                    <option value="online">Online</option>
                    <option value="social_media">Social media</option>
                    <option value="exhibition">Education exhibition</option>
                    <option value="other">Other</option>
                  </select>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-white px-6 py-4 border-t border-gray-100 flex gap-2 justify-end">
              <button className="btn-secondary text-xs" onClick={() => setShowModal(false)}>Cancel</button>
              <button
                className="btn-primary text-xs"
                onClick={submit}
                disabled={createMutation.isPending}
              >
                {createMutation.isPending ? (
                  <><Loader2 size={13} className="animate-spin" /> Adding…</>
                ) : (
                  "Add lead"
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
