"use client";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import toast from "react-hot-toast";
import {
  UserRoundPlus, Eye, EyeOff, Loader2,
  CheckCircle, Copy, ShieldCheck,
} from "lucide-react";
import { authApi } from "@/lib/api";
import { ROLE_META, cn } from "@/lib/utils";
import type { UserRole } from "@/lib/types";

const ROLES: { value: Exclude<UserRole, "owner" | "student">; label: string; desc: string }[] = [
  {
    value: "counsellor",
    label: "Counsellor",
    desc: "Manages leads, initial counselling (stages 1–2)",
  },
  {
    value: "doc_officer",
    label: "Documentation Officer",
    desc: "Collects, uploads and verifies documents (stage 3)",
  },
  {
    value: "visa_officer",
    label: "Visa Officer",
    desc: "Handles application, offer letter, filing, post-visa (stages 4–7)",
  },
  {
    value: "accounts",
    label: "Accounts",
    desc: "Manages fee collection, payments and receipts",
  },
];

interface CreatedUser {
  email: string;
  password: string;
  role: string;
}

export default function CreateUserPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPass, setConfirmPass] = useState("");
  const [role, setRole] = useState<string>("");
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [created, setCreated] = useState<CreatedUser | null>(null);

  const mutation = useMutation({
    mutationFn: () => authApi.createStaff(email.trim(), password, role),
    onSuccess: () => {
      setCreated({ email: email.trim(), password, role });
      toast.success("User created successfully!");
      // Reset form
      setEmail("");
      setPassword("");
      setConfirmPass("");
      setRole("");
    },
    onError: (e: any) => {
      const msg = e?.response?.data?.detail || "Failed to create user. Email may already be in use.";
      toast.error(msg);
    },
  });

  function validate(): boolean {
    const errs: Record<string, string> = {};
    if (!email.trim()) errs.email = "Email address is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
      errs.email = "Please enter a valid email address.";
    if (!password) errs.password = "Password is required.";
    else if (password.length < 8) errs.password = "Password must be at least 8 characters.";
    if (password !== confirmPass) errs.confirm = "Passwords do not match.";
    if (!role) errs.role = "Please select a role for this user.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!validate()) return;
    mutation.mutate();
  }

  function copyToClipboard(text: string, label: string) {
    navigator.clipboard.writeText(text);
    toast.success(`${label} copied to clipboard`);
  }

  const selectedRole = ROLES.find((r) => r.value === role);

  return (
    <div className="max-w-lg space-y-5">
      {/* Header */}
      <div>
        <h1 className="text-lg font-semibold text-gray-900">Create user</h1>
        <p className="text-sm text-gray-500 mt-0.5">
          Provide login credentials and assign a role. The user will complete their
          own profile (name, phone, photo) from their Settings page after first login.
        </p>
      </div>

      {/* Success banner */}
      {created && (
        <div className="visman-card p-5 border-green-200 bg-green-50">
          <div className="flex items-center gap-2 mb-4">
            <CheckCircle size={18} className="text-green-600 flex-shrink-0" />
            <span className="text-sm font-semibold text-green-800">
              User created successfully!
            </span>
          </div>
          <p className="text-xs text-green-700 mb-4">
            Share these credentials securely with the new team member. They can log in
            immediately and update their profile from Settings.
          </p>
          <div className="space-y-2.5">
            {[
              { label: "Email", value: created.email },
              { label: "Password", value: created.password },
              { label: "Role", value: ROLES.find((r) => r.value === created.role)?.label || created.role },
              { label: "Login URL", value: `${typeof window !== "undefined" ? window.location.origin : ""}/login` },
            ].map(({ label, value }) => (
              <div
                key={label}
                className="flex items-center justify-between gap-3 px-3 py-2.5 bg-white rounded-xl border border-green-200"
              >
                <div className="min-w-0">
                  <div className="text-[10px] font-semibold text-gray-400 uppercase tracking-wide">
                    {label}
                  </div>
                  <div className="text-sm font-medium text-gray-900 truncate">{value}</div>
                </div>
                <button
                  onClick={() => copyToClipboard(value, label)}
                  className="p-1.5 rounded-lg text-gray-400 hover:text-brand-600 hover:bg-brand-50 transition-colors flex-shrink-0"
                  title={`Copy ${label}`}
                >
                  <Copy size={13} />
                </button>
              </div>
            ))}
          </div>
          <button
            className="btn-secondary text-xs mt-4 w-full justify-center"
            onClick={() => setCreated(null)}
          >
            Create another user
          </button>
        </div>
      )}

      {/* Form */}
      {!created && (
        <form onSubmit={handleSubmit} noValidate>
          <div className="visman-card p-6 space-y-5">

            {/* Role selection */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-2">
                Role <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                {ROLES.map((r) => {
                  const rm = ROLE_META[r.value];
                  const isSelected = role === r.value;
                  return (
                    <button
                      key={r.value}
                      type="button"
                      onClick={() => { setRole(r.value); setErrors((e) => ({ ...e, role: "" })); }}
                      className={cn(
                        "flex flex-col items-start gap-1 p-3 rounded-xl border text-left transition-all",
                        isSelected
                          ? "border-brand-400 bg-brand-50"
                          : "border-gray-100 hover:border-gray-200 hover:bg-gray-50"
                      )}
                    >
                      <div className="flex items-center gap-2 w-full">
                        <div
                          className="w-5 h-5 rounded-full flex-shrink-0"
                          style={{ background: isSelected ? rm.color : "#e5e7eb" }}
                        />
                        <span
                          className={cn(
                            "text-xs font-semibold",
                            isSelected ? "text-brand-700" : "text-gray-800"
                          )}
                        >
                          {r.label}
                        </span>
                        {isSelected && (
                          <CheckCircle size={13} className="text-brand-600 ml-auto flex-shrink-0" />
                        )}
                      </div>
                      <p className="text-[10px] text-gray-400 leading-relaxed pl-7">{r.desc}</p>
                    </button>
                  );
                })}
              </div>
              {errors.role && (
                <p className="text-xs text-red-600 mt-1.5">{errors.role}</p>
              )}
            </div>

            {/* Divider */}
            <div className="h-px bg-gray-100" />

            {/* Email */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Corporate email <span className="text-red-500">*</span>
              </label>
              <input
                type="email"
                className={cn("input", errors.email && "border-red-400 focus:ring-red-400")}
                placeholder="priya@yourconsultancy.com"
                value={email}
                onChange={(e) => { setEmail(e.target.value); setErrors((err) => ({ ...err, email: "" })); }}
                autoComplete="off"
              />
              {errors.email ? (
                <p className="text-xs text-red-600 mt-1">{errors.email}</p>
              ) : (
                <p className="text-[10px] text-gray-400 mt-1">
                  This will be their login email. Cannot be changed by them.
                </p>
              )}
            </div>

            {/* Password */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showPass ? "text" : "password"}
                  className={cn("input pr-10", errors.password && "border-red-400 focus:ring-red-400")}
                  placeholder="Min. 8 characters"
                  value={password}
                  onChange={(e) => { setPassword(e.target.value); setErrors((err) => ({ ...err, password: "" })); }}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowPass((p) => !p)}
                  tabIndex={-1}
                >
                  {showPass ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-600 mt-1">{errors.password}</p>
              )}
            </div>

            {/* Confirm password */}
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                Confirm password <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <input
                  type={showConfirm ? "text" : "password"}
                  className={cn("input pr-10", errors.confirm && "border-red-400 focus:ring-red-400")}
                  placeholder="Re-enter password"
                  value={confirmPass}
                  onChange={(e) => { setConfirmPass(e.target.value); setErrors((err) => ({ ...err, confirm: "" })); }}
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  onClick={() => setShowConfirm((p) => !p)}
                  tabIndex={-1}
                >
                  {showConfirm ? <EyeOff size={15} /> : <Eye size={15} />}
                </button>
              </div>
              {errors.confirm && (
                <p className="text-xs text-red-600 mt-1">{errors.confirm}</p>
              )}
            </div>

            {/* Info box */}
            <div className="flex items-start gap-2.5 p-3.5 bg-blue-50 border border-blue-100 rounded-xl">
              <ShieldCheck size={15} className="text-blue-500 flex-shrink-0 mt-0.5" />
              <div className="text-xs text-blue-700 leading-relaxed">
                <strong>What happens next:</strong> The user receives login credentials from you.
                On first login, they go to <strong>Settings</strong> to fill in their full name,
                phone number, and profile photo. No further action is needed from you.
              </div>
            </div>
          </div>

          {/* Submit */}
          <div className="flex items-center gap-3 mt-4">
            <button
              type="submit"
              className="btn-primary gap-2"
              disabled={mutation.isPending}
            >
              {mutation.isPending ? (
                <><Loader2 size={15} className="animate-spin" /> Creating user…</>
              ) : (
                <><UserRoundPlus size={15} /> Create user</>
              )}
            </button>
            <span className="text-xs text-gray-400">
              Only the owner can create or manage users.
            </span>
          </div>
        </form>
      )}
    </div>
  );
}
