"use client";
import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import {
  Globe, Building2, User, Mail, Lock, Phone,
  MapPin, Eye, EyeOff, Loader2, CheckCircle,
  ArrowRight, ArrowLeft,
} from "lucide-react";
import { api } from "@/lib/api";
import { cn } from "@/lib/utils";

// ── Steps ─────────────────────────────────────────────────────
const STEPS = [
  { id: 1, label: "Consultancy",  icon: Building2 },
  { id: 2, label: "Owner account", icon: User      },
  { id: 3, label: "Confirm",      icon: CheckCircle },
];

interface FormData {
  consultancy_name: string;
  consultancy_email: string;
  consultancy_phone: string;
  consultancy_address: string;
  owner_full_name: string;
  owner_email: string;
  owner_password: string;
  owner_confirm: string;
  owner_phone: string;
}

const INIT: FormData = {
  consultancy_name: "", consultancy_email: "", consultancy_phone: "",
  consultancy_address: "", owner_full_name: "", owner_email: "",
  owner_password: "", owner_confirm: "", owner_phone: "",
};

export default function OnboardingPage() {
  const router = useRouter();
  const [step, setStep] = useState(1);
  const [form, setForm] = useState<FormData>(INIT);
  const [errors, setErrors] = useState<Partial<FormData>>({});
  const [showPass, setShowPass] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [done, setDone] = useState(false);

  const set = (key: keyof FormData) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setErrors((err) => ({ ...err, [key]: "" }));
  };

  // ── Validation ───────────────────────────────────────────────
  function validateStep1(): boolean {
    const errs: Partial<FormData> = {};
    if (!form.consultancy_name.trim()) errs.consultancy_name = "Consultancy name is required.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function validateStep2(): boolean {
    const errs: Partial<FormData> = {};
    if (!form.owner_full_name.trim()) errs.owner_full_name = "Your full name is required.";
    if (!form.owner_email.trim()) errs.owner_email = "Email is required.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.owner_email))
      errs.owner_email = "Enter a valid email address.";
    if (!form.owner_password) errs.owner_password = "Password is required.";
    else if (form.owner_password.length < 8)
      errs.owner_password = "Password must be at least 8 characters.";
    if (form.owner_password !== form.owner_confirm)
      errs.owner_confirm = "Passwords do not match.";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  }

  function next() {
    if (step === 1 && !validateStep1()) return;
    if (step === 2 && !validateStep2()) return;
    setStep((s) => s + 1);
  }

  // ── Submit ────────────────────────────────────────────────────
  const mutation = useMutation({
    mutationFn: async () => {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api/v1";
      const res = await fetch(`${apiUrl}/onboarding/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          consultancy_name:    form.consultancy_name.trim(),
          consultancy_email:   form.consultancy_email.trim() || undefined,
          consultancy_phone:   form.consultancy_phone.trim() || undefined,
          consultancy_address: form.consultancy_address.trim() || undefined,
          owner_full_name:     form.owner_full_name.trim(),
          owner_email:         form.owner_email.trim(),
          owner_password:      form.owner_password,
          owner_phone:         form.owner_phone.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.detail || `Server error: ${res.status}`);
      }
      return data;
    },
    onSuccess: () => {
      setDone(true);
    },
    onError: (e: any) => {
      const msg =
        e?.response?.data?.detail ||
        e?.message ||
        `Setup failed (${e?.response?.status || "no response"}). Check backend terminal for details.`;
      toast.error(msg, { duration: 8000 });
      setStep(1);
    },
  });

  // ── Field helper ──────────────────────────────────────────────
  function Field({
    label, name, placeholder, type = "text", icon: Icon, required = false,
    showToggle, onToggle, show,
  }: {
    label: string; name: keyof FormData; placeholder: string; type?: string;
    icon: React.ElementType; required?: boolean;
    showToggle?: boolean; onToggle?: () => void; show?: boolean;
  }) {
    const err = errors[name];
    return (
      <div>
        <label className="block text-xs font-semibold text-gray-600 mb-1.5">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
        <div className="relative">
          <Icon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
          <input
            type={showToggle ? (show ? "text" : "password") : type}
            className={cn(
              "input pl-9",
              showToggle && "pr-10",
              err && "border-red-400 focus:ring-red-400"
            )}
            placeholder={placeholder}
            value={form[name]}
            onChange={set(name)}
            autoComplete={type === "password" ? "new-password" : "off"}
          />
          {showToggle && onToggle && (
            <button
              type="button"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              onClick={onToggle}
              tabIndex={-1}
            >
              {show ? <EyeOff size={14} /> : <Eye size={14} />}
            </button>
          )}
        </div>
        {err && <p className="text-xs text-red-600 mt-1">{err}</p>}
      </div>
    );
  }

  // ── Success screen ────────────────────────────────────────────
  if (done) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50/30 flex items-center justify-center px-4">
        <div className="visman-card p-10 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-green-100 rounded-2xl flex items-center justify-center mx-auto mb-5">
            <CheckCircle size={32} className="text-green-600" />
          </div>
          <h2 className="text-xl font-semibold text-gray-900 mb-2">
            VISMAN is ready!
          </h2>
          <p className="text-sm text-gray-500 mb-2">
            <strong>{form.consultancy_name}</strong> has been set up successfully.
            9 default countries have been added.
          </p>
          <p className="text-sm text-gray-500 mb-8">
            Sign in with your owner credentials to get started.
          </p>
          <button
            className="btn-primary w-full justify-center gap-2"
            onClick={() => router.replace("/login")}
          >
            Go to login <ArrowRight size={15} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-blue-50/30 flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-lg">

        {/* Logo */}
        <div className="flex items-center justify-center gap-3 mb-8">
          <div className="w-10 h-10 bg-brand-600 rounded-xl flex items-center justify-center shadow-lg">
            <Globe className="text-white" size={20} />
          </div>
          <div>
            <div className="text-xl font-semibold text-gray-900 tracking-tight">VISMAN</div>
            <div className="text-xs text-gray-500">Visa Management CRM — First-time setup</div>
          </div>
        </div>

        {/* Step indicators */}
        <div className="flex items-center justify-center gap-2 mb-8">
          {STEPS.map((s, i) => {
            const Icon = s.icon;
            const isActive = step === s.id;
            const isDone = step > s.id;
            return (
              <div key={s.id} className="flex items-center gap-2">
                <div className="flex items-center gap-2">
                  <div
                    className={cn(
                      "w-8 h-8 rounded-full flex items-center justify-center flex-shrink-0 border-2 transition-all",
                      isDone  ? "bg-green-600 border-green-600" :
                      isActive ? "bg-brand-600 border-brand-600" :
                                 "bg-white border-gray-200"
                    )}
                  >
                    {isDone ? (
                      <CheckCircle size={14} color="#fff" />
                    ) : (
                      <Icon size={14} color={isActive ? "#fff" : "#9ca3af"} />
                    )}
                  </div>
                  <span
                    className={cn(
                      "text-xs font-medium",
                      isActive ? "text-brand-700" : isDone ? "text-green-700" : "text-gray-400"
                    )}
                  >
                    {s.label}
                  </span>
                </div>
                {i < STEPS.length - 1 && (
                  <div className={cn("w-8 h-px mx-1", step > s.id ? "bg-green-400" : "bg-gray-200")} />
                )}
              </div>
            );
          })}
        </div>

        {/* Card */}
        <div className="visman-card p-7">

          {/* ── STEP 1: Consultancy ── */}
          {step === 1 && (
            <div className="space-y-4">
              <div className="mb-5">
                <h2 className="text-base font-semibold text-gray-900">Consultancy details</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Basic information about your visa consultancy.
                </p>
              </div>
              <Field label="Consultancy name"    name="consultancy_name"    placeholder="Bright Futures Visa Consultancy" icon={Building2} required />
              <Field label="Consultancy email"   name="consultancy_email"   placeholder="info@brightfutures.in"          icon={Mail}      type="email" />
              <Field label="Consultancy phone"   name="consultancy_phone"   placeholder="+91 79 1234 5678"               icon={Phone} />
              <div>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  Address <span className="text-gray-400">(optional)</span>
                </label>
                <div className="relative">
                  <MapPin size={14} className="absolute left-3 top-3 text-gray-400 pointer-events-none" />
                  <textarea
                    className="input pl-9 min-h-[72px] resize-none"
                    placeholder="Office address…"
                    value={form.consultancy_address}
                    onChange={set("consultancy_address")}
                  />
                </div>
              </div>
            </div>
          )}

          {/* ── STEP 2: Owner account ── */}
          {step === 2 && (
            <div className="space-y-4">
              <div className="mb-5">
                <h2 className="text-base font-semibold text-gray-900">Owner account</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Create your owner login. You'll have full access to everything.
                </p>
              </div>
              <Field label="Your full name"  name="owner_full_name" placeholder="Kathan Shah"             icon={User}  required />
              <Field label="Owner email"     name="owner_email"     placeholder="owner@consultancy.com"   icon={Mail}  type="email" required />
              <Field label="Phone number"    name="owner_phone"     placeholder="+91 98765 43210"         icon={Phone} />
              <Field
                label="Password" name="owner_password" placeholder="Min. 8 characters"
                icon={Lock} required
                showToggle onToggle={() => setShowPass((p) => !p)} show={showPass}
              />
              <Field
                label="Confirm password" name="owner_confirm" placeholder="Re-enter password"
                icon={Lock} required
                showToggle onToggle={() => setShowConfirm((p) => !p)} show={showConfirm}
              />
            </div>
          )}

          {/* ── STEP 3: Confirm ── */}
          {step === 3 && (
            <div>
              <div className="mb-5">
                <h2 className="text-base font-semibold text-gray-900">Confirm & finish</h2>
                <p className="text-xs text-gray-500 mt-1">
                  Review your details before completing setup.
                </p>
              </div>

              <div className="space-y-3 mb-6">
                {/* Consultancy summary */}
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                    Consultancy
                  </div>
                  {[
                    ["Name",    form.consultancy_name],
                    ["Email",   form.consultancy_email  || "—"],
                    ["Phone",   form.consultancy_phone  || "—"],
                    ["Address", form.consultancy_address || "—"],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between py-1.5 border-b border-gray-100 last:border-0">
                      <span className="text-xs text-gray-500">{l}</span>
                      <span className="text-xs font-medium text-gray-900 max-w-[220px] text-right truncate">{v}</span>
                    </div>
                  ))}
                </div>

                {/* Owner summary */}
                <div className="p-4 bg-gray-50 rounded-xl border border-gray-100">
                  <div className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-3">
                    Owner account
                  </div>
                  {[
                    ["Full name", form.owner_full_name],
                    ["Email",     form.owner_email],
                    ["Phone",     form.owner_phone || "—"],
                    ["Password",  "••••••••"],
                  ].map(([l, v]) => (
                    <div key={l} className="flex justify-between py-1.5 border-b border-gray-100 last:border-0">
                      <span className="text-xs text-gray-500">{l}</span>
                      <span className="text-xs font-medium text-gray-900">{v}</span>
                    </div>
                  ))}
                </div>

                {/* Countries note */}
                <div className="flex items-start gap-2.5 p-3.5 bg-blue-50 border border-blue-100 rounded-xl">
                  <Globe size={14} className="text-blue-500 flex-shrink-0 mt-0.5" />
                  <p className="text-xs text-blue-700">
                    <strong>9 default countries</strong> will be added automatically:
                    Canada, UK, Australia, USA, Germany, Ireland, New Zealand, Netherlands, Dubai.
                    You can add more from the Countries page anytime.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* Navigation buttons */}
          <div className="flex items-center justify-between mt-6 pt-5 border-t border-gray-100">
            {step > 1 ? (
              <button
                className="btn-secondary gap-2 text-sm"
                onClick={() => setStep((s) => s - 1)}
                disabled={mutation.isPending}
              >
                <ArrowLeft size={14} /> Back
              </button>
            ) : (
              <div />
            )}

            {step < 3 ? (
              <button className="btn-primary gap-2 text-sm" onClick={next}>
                Continue <ArrowRight size={14} />
              </button>
            ) : (
              <button
                className="btn-primary gap-2 text-sm"
                onClick={() => mutation.mutate()}
                disabled={mutation.isPending}
              >
                {mutation.isPending ? (
                  <><Loader2 size={14} className="animate-spin" /> Setting up…</>
                ) : (
                  <><CheckCircle size={14} /> Complete setup</>
                )}
              </button>
            )}
          </div>
        </div>

        <p className="text-center text-xs text-gray-400 mt-5">
          VISMAN by Anagha Softwares · anaghasoftwares.co.in
        </p>
      </div>
    </div>
  );
}
