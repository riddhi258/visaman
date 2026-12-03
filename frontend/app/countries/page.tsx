"use client";
import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Plus, Globe, X, Loader2 } from "lucide-react";
import { countriesApi } from "@/lib/api";
import type { Country } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function CountriesPage() {
  const qc = useQueryClient();
  const [showModal, setShowModal] = useState(false);
  const [name, setName] = useState("");
  const [flag, setFlag] = useState("");
  const [err, setErr] = useState("");

  const { data: countries = [], isLoading } = useQuery<Country[]>({
    queryKey: ["countries"],
    queryFn: () => countriesApi.list().then((r) => r.data),
  });

  const addMutation = useMutation({
    mutationFn: () => countriesApi.add(name.trim(), flag.trim()),
    onSuccess: () => {
      toast.success(`${name} added successfully`);
      qc.invalidateQueries({ queryKey: ["countries"] });
      setShowModal(false);
      setName(""); setFlag("");
    },
    onError: (e: any) => toast.error(e?.response?.data?.detail || "Failed to add country"),
  });

  function submit() {
    if (!name.trim() || !flag.trim()) { setErr("Both name and flag emoji are required."); return; }
    setErr("");
    addMutation.mutate();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-lg font-semibold text-gray-900">Countries</h1>
          <p className="text-sm text-gray-500 mt-0.5">
            Manage country-specific student visa workflows.
          </p>
        </div>
        <button className="btn-primary gap-2" onClick={() => setShowModal(true)}>
          <Plus size={15} /> Add country
        </button>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center h-40">
          <Loader2 className="animate-spin text-gray-300" size={24} />
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-4">
          {countries.map((c) => (
            <div key={c.id} className="visman-card p-4 flex items-center gap-3">
              <span className="text-3xl leading-none">{c.flag_emoji}</span>
              <div>
                <div className="text-sm font-semibold text-gray-900">{c.name}</div>
                <div className="text-xs text-gray-400 mt-0.5">Student visa active</div>
              </div>
              <div className="ml-auto">
                <span className="pill-green text-[10px]">Active</span>
              </div>
            </div>
          ))}

          {/* Add new placeholder */}
          <button
            className="visman-card p-4 flex items-center gap-3 border-dashed hover:bg-gray-50 transition-colors"
            onClick={() => setShowModal(true)}
          >
            <div className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center">
              <Plus size={18} className="text-gray-400" />
            </div>
            <span className="text-sm text-gray-400">Add new country</span>
          </button>
        </div>
      )}

      {/* Add country modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-2xl shadow-modal w-full max-w-sm p-6">
            <div className="flex items-center justify-between mb-5">
              <h2 className="text-sm font-semibold text-gray-900">Add new country</h2>
              <button onClick={() => setShowModal(false)} className="p-1 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
                <X size={16} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Country name *</label>
                <input
                  className="input"
                  placeholder="e.g. Singapore"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-gray-600 mb-1.5">Flag emoji *</label>
                <input
                  className="input text-2xl"
                  placeholder="🇸🇬"
                  value={flag}
                  onChange={(e) => setFlag(e.target.value)}
                  maxLength={4}
                />
                <p className="text-[10px] text-gray-400 mt-1">
                  Copy a flag emoji from emojipedia.org or your keyboard.
                </p>
              </div>
              {err && (
                <p className="text-xs text-red-600 bg-red-50 px-3 py-2 rounded-lg">{err}</p>
              )}

              {/* Preview */}
              {(name || flag) && (
                <div className="flex items-center gap-3 p-3 bg-gray-50 rounded-xl border border-gray-100">
                  <span className="text-2xl">{flag || "🌐"}</span>
                  <div>
                    <div className="text-sm font-semibold text-gray-900">{name || "Country name"}</div>
                    <div className="text-xs text-gray-400">Student visa active</div>
                  </div>
                </div>
              )}
            </div>

            <div className="flex gap-2 justify-end mt-5">
              <button className="btn-secondary text-xs" onClick={() => setShowModal(false)}>Cancel</button>
              <button
                className="btn-primary text-xs"
                onClick={submit}
                disabled={addMutation.isPending}
              >
                {addMutation.isPending ? (
                  <><Loader2 size={13} className="animate-spin" /> Adding…</>
                ) : (
                  <><Globe size={13} /> Add country</>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
