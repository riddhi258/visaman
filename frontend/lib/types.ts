// ── ROLES ─────────────────────────────────────────────────────
export type UserRole =
  | "owner"
  | "counsellor"
  | "doc_officer"
  | "visa_officer"
  | "accounts"
  | "student";

// ── STAGES ───────────────────────────────────────────────────
export type StageId =
  | "lead_generation"
  | "counselling"
  | "documentation"
  | "application"
  | "offer_letter"
  | "visa_filing"
  | "post_visa";

export const STAGE_ORDER: StageId[] = [
  "lead_generation",
  "counselling",
  "documentation",
  "application",
  "offer_letter",
  "visa_filing",
  "post_visa",
];

export const STAGE_META: Record<
  StageId,
  { name: string; short: string; icon: string; color: string; bg: string; textColor: string; role: UserRole }
> = {
  lead_generation: { name: "Lead Generation",  short: "Lead",    icon: "Target",       color: "#d97706", bg: "#fffbeb", textColor: "#92400e", role: "counsellor"   },
  counselling:     { name: "Counselling",       short: "Counsel", icon: "Users",        color: "#7c3aed", bg: "#f5f3ff", textColor: "#4c1d95", role: "counsellor"   },
  documentation:   { name: "Documentation",     short: "Docs",    icon: "FileText",     color: "#2563eb", bg: "#eff6ff", textColor: "#1e40af", role: "doc_officer"  },
  application:     { name: "Application",       short: "Apply",   icon: "ClipboardList",color: "#0d9488", bg: "#f0fdfa", textColor: "#134e4a", role: "visa_officer" },
  offer_letter:    { name: "Offer Letter",      short: "Offer",   icon: "Mail",         color: "#16a34a", bg: "#f0fdf4", textColor: "#14532d", role: "visa_officer" },
  visa_filing:     { name: "Visa Filing",       short: "Filing",  icon: "BookOpen",     color: "#4f46e5", bg: "#eef2ff", textColor: "#312e81", role: "visa_officer" },
  post_visa:       { name: "Post-Visa",         short: "Post",    icon: "Plane",        color: "#0284c7", bg: "#f0f9ff", textColor: "#0c4a6e", role: "visa_officer" },
};

export const ROLE_STAGES: Record<UserRole, StageId[]> = {
  owner:        STAGE_ORDER,
  counsellor:   ["lead_generation", "counselling"],
  doc_officer:  ["documentation"],
  visa_officer: ["application", "offer_letter", "visa_filing", "post_visa"],
  accounts:     [],
  student:      [],
};

// ── PROFILE ──────────────────────────────────────────────────
export interface Profile {
  id: string;
  full_name: string;
  role: UserRole;
  email: string;
  phone?: string;
  photo_url?: string;
  consultancy_id: string;
  date_format: string;
  time_format: string;
  theme: string;
  created_at: string;
}

// ── COUNTRY ──────────────────────────────────────────────────
export interface Country {
  id: string;
  name: string;
  flag_emoji: string;
  is_active: boolean;
}

// ── APPLICANT ────────────────────────────────────────────────
export type ApplicantStatus = "new" | "on-track" | "urgent" | "on-hold" | "closed";

export interface Applicant {
  id: string;
  consultancy_id: string;
  student_user_id?: string;
  full_name: string;
  email?: string;
  phone?: string;
  country_id?: string;
  country?: Country;
  course?: string;
  university?: string;
  current_stage: StageId;
  status: ApplicantStatus;
  stage_assignee_id?: string;
  assignee?: Profile;
  lead_source?: string;
  referral_agent?: string;
  stage_deadline?: string;
  app_deadline?: string;
  closed: boolean;
  closed_on?: string;
  closed_by?: string;
  created_at: string;
  updated_at: string;
}

// ── STAGE HISTORY ────────────────────────────────────────────
export interface StageHistory {
  id: string;
  applicant_id: string;
  stage: StageId;
  assignee_id?: string;
  handler?: Profile;
  started_at: string;
  completed_at?: string;
  note?: string;
  direction: "forward" | "backward";
}

// ── NOTE ─────────────────────────────────────────────────────
export interface Note {
  id: string;
  applicant_id: string;
  author_id: string;
  author?: Profile;
  content: string;
  is_system: boolean;
  created_at: string;
}

// ── DOCUMENT ─────────────────────────────────────────────────
export type DocStatus = "pending" | "uploaded" | "verified" | "rejected";

export interface ApplicantDocument {
  id: string;
  applicant_id: string;
  template_id?: string;
  name: string;
  status: DocStatus;
  file_url?: string;
  file_name?: string;
  file_size?: number;
  uploaded_by?: string;
  uploader?: Profile;
  uploaded_at?: string;
  verified_by?: string;
  verifier?: Profile;
  verified_at?: string;
  rejection_note?: string;
  expires_on?: string;
  is_required: boolean;
  created_at: string;
}

// ── REQUEST ──────────────────────────────────────────────────
export type RequestType =
  | "document_upload" | "document_resubmission" | "fee_payment"
  | "call" | "meeting" | "follow_up" | "additional_info"
  | "biometric" | "form_signature" | "bank_details" | "receipt_confirm";

export interface ApplicantRequest {
  id: string;
  applicant_id: string;
  sent_by: string;
  sender?: Profile;
  request_type: RequestType;
  message?: string;
  is_resolved: boolean;
  created_at: string;
}

// ── TASK ─────────────────────────────────────────────────────
export interface Task {
  id: string;
  consultancy_id: string;
  assigned_to: string;
  assigned_to_profile?: Profile;
  assigned_by: string;
  assigned_by_profile?: Profile;
  applicant_id?: string;
  title: string;
  description?: string;
  due_date?: string;
  is_done: boolean;
  done_at?: string;
  created_at: string;
}

// ── FINANCE ──────────────────────────────────────────────────
export type PaymentStatus = "pending" | "paid" | "overdue" | "partial";

export interface FeeRecord {
  id: string;
  applicant_id: string;
  applicant?: Applicant;
  consultancy_id: string;
  fee_type: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  due_date?: string;
  paid_on?: string;
  payment_method?: string;
  razorpay_order_id?: string;
  razorpay_payment_id?: string;
  receipt_url?: string;
  recorded_by?: string;
  created_at: string;
}

// ── NOTIFICATION ─────────────────────────────────────────────
export interface Notification {
  id: string;
  user_id: string;
  title: string;
  body?: string;
  type?: string;
  is_read: boolean;
  related_id?: string;
  created_at: string;
}

// ── API RESPONSE ─────────────────────────────────────────────
export interface ApiError {
  detail: string;
}

// ── AUTH STORE ───────────────────────────────────────────────
export interface AuthState {
  token: string | null;
  profile: Profile | null;
  isLoading: boolean;
  setAuth: (token: string, profile: Profile) => void;
  clearAuth: () => void;
}

// ── ROLE ALLOWED REQUESTS ─────────────────────────────────────
export const ROLE_REQUESTS: Record<UserRole, { type: RequestType; label: string; icon: string; color: string; bg: string }[]> = {
  owner: [
    { type: "document_upload",     label: "Request document upload", icon: "FileText",      color: "#2563eb", bg: "#eff6ff" },
    { type: "fee_payment",         label: "Request fee payment",     icon: "IndianRupee",   color: "#16a34a", bg: "#f0fdf4" },
    { type: "call",                label: "Request a call",          icon: "Phone",         color: "#7c3aed", bg: "#f5f3ff" },
  ],
  counsellor: [
    { type: "call",                label: "Request a call",          icon: "Phone",         color: "#7c3aed", bg: "#f5f3ff" },
    { type: "meeting",             label: "Schedule meeting",        icon: "Calendar",      color: "#4f46e5", bg: "#eef2ff" },
    { type: "follow_up",           label: "Send follow-up",          icon: "Bell",          color: "#d97706", bg: "#fffbeb" },
  ],
  doc_officer: [
    { type: "document_upload",     label: "Request document upload", icon: "FileText",      color: "#2563eb", bg: "#eff6ff" },
    { type: "document_resubmission",label:"Request re-submission",   icon: "FileWarning",   color: "#dc2626", bg: "#fef2f2" },
  ],
  visa_officer: [
    { type: "additional_info",     label: "Request additional info", icon: "Info",          color: "#0d9488", bg: "#f0fdfa" },
    { type: "biometric",           label: "Biometric appointment",   icon: "Fingerprint",   color: "#4f46e5", bg: "#eef2ff" },
    { type: "form_signature",      label: "Request form signature",  icon: "PenLine",       color: "#7c3aed", bg: "#f5f3ff" },
  ],
  accounts: [
    { type: "fee_payment",         label: "Request fee payment",     icon: "IndianRupee",   color: "#16a34a", bg: "#f0fdf4" },
    { type: "bank_details",        label: "Request bank details",    icon: "Building2",     color: "#d97706", bg: "#fffbeb" },
    { type: "receipt_confirm",     label: "Confirm payment receipt", icon: "Receipt",       color: "#2563eb", bg: "#eff6ff" },
  ],
  student: [],
};
