"use client";
import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import toast from "react-hot-toast";
import { Camera, Loader2, Save } from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { authApi } from "@/lib/api";
import { ROLE_META, getInitials } from "@/lib/utils";

export default function SettingsPage() {
  const profile = useAuthStore((s) => s.profile);
  const setAuth = useAuthStore((s) => s.setAuth);
  const token = useAuthStore((s) => s.token);
  const qc = useQueryClient();

  const [fullName, setFullName] = useState(profile?.full_name || "");
  const [phone, setPhone] = useState(profile?.phone || "");
  const [dateFormat, setDateFormat] = useState(profile?.date_format || "DD MMM YYYY");
  const [timeFormat, setTimeFormat] = useState(profile?.time_format || "12h");
  const [theme, setTheme] = useState(profile?.theme || "light");

  const roleMeta = profile ? ROLE_META[profile.role] : null;

  const saveMutation = useMutation({
    mutationFn: () =>
      authApi.updateMe({ full_name: fullName, phone, date_format: dateFormat, time_format: timeFormat, theme }),
    onSuccess: async (res) => {
      const updatedProfile = res.data;
      if (token) setAuth(token, updatedProfile);
      toast.success("Profile updated successfully");
      qc.invalidateQueries({ queryKey: ["me"] });
    },
    onError: () => toast.error("Failed to update profile"),
  });

  if (!profile || !roleMeta) return null;

  return (
    <div className="max-w-2xl space-y-5">
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Settings</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Manage your profile, preferences and account security.
        </p>
      </div>

      {/* Profile card */}
      <div className="visman-card p-6">
        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">Profile</div>

        {/* Avatar */}
        <div className="flex items-center gap-4 mb-6">
          <div className="relative">
            <div
              className="avatar w-14 h-14 text-lg"
              style={{
                background: roleMeta.bg,
                color: roleMeta.color,
                borderColor: roleMeta.color + "44",
              }}
            >
              {getInitials(profile.full_name)}
            </div>
            <button className="absolute -bottom-1 -right-1 w-6 h-6 bg-brand-600 rounded-full flex items-center justify-center text-white hover:bg-brand-700 transition-colors">
              <Camera size={11} />
            </button>
          </div>
          <div>
            <div className="text-sm font-semibold text-gray-900">{profile.full_name}</div>
            <div
              className="pill text-xs mt-1"
              style={{ background: roleMeta.bg, color: roleMeta.color }}
            >
              {roleMeta.label}
            </div>
          </div>
        </div>

        {/* Fields */}
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Full name</label>
              <input
                className="input"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-600 mb-1.5">Phone number</label>
              <input
                className="input"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="+91 98765 43210"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">Corporate email</label>
            <input
              className="input bg-gray-50 cursor-not-allowed"
              value={profile.email}
              disabled
              readOnly
            />
            <p className="text-[10px] text-gray-400 mt-1">Email cannot be changed. Contact your owner.</p>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-600 mb-1.5">New password</label>
            <input
              className="input"
              type="password"
              placeholder="Leave blank to keep current password"
            />
          </div>
        </div>
      </div>

      {/* Preferences card */}
      <div className="visman-card p-6">
        <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-4">
          Preferences
        </div>
        <div className="space-y-4">
          <div className="flex items-center justify-between py-3 border-b border-gray-50">
            <div>
              <div className="text-sm font-medium text-gray-800">Theme</div>
              <div className="text-xs text-gray-400 mt-0.5">Choose your display theme</div>
            </div>
            <select
              className="input w-40"
              value={theme}
              onChange={(e) => setTheme(e.target.value)}
            >
              <option value="light">Light</option>
              <option value="dark">Dark (coming soon)</option>
              <option value="system">System default</option>
            </select>
          </div>

          <div className="flex items-center justify-between py-3 border-b border-gray-50">
            <div>
              <div className="text-sm font-medium text-gray-800">Date format</div>
              <div className="text-xs text-gray-400 mt-0.5">How dates appear across the app</div>
            </div>
            <select
              className="input w-40"
              value={dateFormat}
              onChange={(e) => setDateFormat(e.target.value)}
            >
              <option value="DD MMM YYYY">19 May 2026</option>
              <option value="MM/DD/YYYY">05/19/2026</option>
              <option value="YYYY-MM-DD">2026-05-19</option>
            </select>
          </div>

          <div className="flex items-center justify-between py-3">
            <div>
              <div className="text-sm font-medium text-gray-800">Time format</div>
              <div className="text-xs text-gray-400 mt-0.5">12-hour or 24-hour clock</div>
            </div>
            <select
              className="input w-40"
              value={timeFormat}
              onChange={(e) => setTimeFormat(e.target.value)}
            >
              <option value="12h">12-hour (2:30 PM)</option>
              <option value="24h">24-hour (14:30)</option>
            </select>
          </div>
        </div>
      </div>

      {/* Save button */}
      <div className="flex justify-end">
        <button
          className="btn-primary gap-2"
          onClick={() => saveMutation.mutate()}
          disabled={saveMutation.isPending}
        >
          {saveMutation.isPending ? (
            <><Loader2 size={15} className="animate-spin" /> Saving…</>
          ) : (
            <><Save size={15} /> Save changes</>
          )}
        </button>
      </div>
    </div>
  );
}
