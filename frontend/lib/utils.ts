import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import { format, parseISO } from "date-fns";
import type { ApplicantStatus, DocStatus, UserRole } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function getInitials(name: string): string {
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

export function formatDate(
  dateStr: string | null | undefined,
  fmt = "dd MMM yyyy"
): string {
  if (!dateStr) return "—";
  try {
    return format(parseISO(dateStr), fmt);
  } catch {
    return dateStr;
  }
}

export function formatCurrency(amount: number, currency = "INR"): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(amount);
}

// ── STATUS COLORS ─────────────────────────────────────────────
export const STATUS_STYLES: Record<
  ApplicantStatus,
  { label: string; bg: string; text: string; dot: string }
> = {
  new:       { label: "New",       bg: "bg-blue-50",   text: "text-blue-700",   dot: "bg-blue-500"   },
  "on-track":{ label: "On Track",  bg: "bg-green-50",  text: "text-green-700",  dot: "bg-green-500"  },
  urgent:    { label: "Urgent",    bg: "bg-red-50",    text: "text-red-700",    dot: "bg-red-500"    },
  "on-hold": { label: "On Hold",   bg: "bg-amber-50",  text: "text-amber-700",  dot: "bg-amber-500"  },
  closed:    { label: "Closed",    bg: "bg-gray-100",  text: "text-gray-700",   dot: "bg-gray-400"   },
};

export const DOC_STATUS_STYLES: Record<
  DocStatus,
  { label: string; bg: string; text: string }
> = {
  pending:  { label: "Pending",  bg: "bg-red-50",    text: "text-red-700"   },
  uploaded: { label: "Uploaded", bg: "bg-blue-50",   text: "text-blue-700"  },
  verified: { label: "✓ Verified",bg: "bg-green-50", text: "text-green-700" },
  rejected: { label: "Rejected", bg: "bg-red-100",   text: "text-red-800"   },
};

// ── ROLE META ─────────────────────────────────────────────────
export const ROLE_META: Record<
  UserRole,
  { label: string; color: string; bg: string }
> = {
  owner:       { label: "Owner",                 color: "#4f46e5", bg: "#eef2ff" },
  counsellor:  { label: "Counsellor",            color: "#7c3aed", bg: "#f5f3ff" },
  doc_officer: { label: "Documentation Officer", color: "#2563eb", bg: "#eff6ff" },
  visa_officer:{ label: "Visa Officer",          color: "#0d9488", bg: "#f0fdfa" },
  accounts:    { label: "Accounts",              color: "#16a34a", bg: "#f0fdf4" },
  student:     { label: "Student",               color: "#d97706", bg: "#fffbeb" },
};

// ── NAV ITEMS PER ROLE ────────────────────────────────────────
export const ROLE_NAV: Record<UserRole, { id: string; label: string; href: string; icon: string; divBefore?: boolean }[]> = {
  owner: [
    { id: "dashboard",     label: "Dashboard",        href: "/dashboard",       icon: "LayoutDashboard" },
    { id: "leads",         label: "Leads",            href: "/leads",           icon: "UserPlus"        },
    { id: "pipeline",      label: "Pipeline",         href: "/pipeline",        icon: "ArrowRight"      },
    { id: "team",          label: "Team tasks",       href: "/team",            icon: "UsersRound"      },
    { id: "finance",       label: "Finance",          href: "/finance",         icon: "IndianRupee"     },
    { id: "analytics",     label: "Analytics",        href: "/analytics",       icon: "BarChart2"       },
    { id: "countries",     label: "Countries",        href: "/countries",       icon: "Globe"           },
    { id: "applicants",    label: "Applicants",       href: "/applicants",      icon: "Users",          divBefore: true },
    { id: "my_applicants", label: "My applicants",    href: "/my-applicants",   icon: "UserCheck",      divBefore: true },
    { id: "create_user",   label: "Create user",      href: "/create-user",     icon: "UserRoundPlus",  divBefore: true },
    { id: "settings",      label: "Settings",         href: "/settings",        icon: "Settings"        },
  ],
  counsellor: [
    { id: "dashboard",     label: "Dashboard",        href: "/dashboard",       icon: "LayoutDashboard" },
    { id: "queue",         label: "Incoming queue",   href: "/queue",           icon: "Inbox"           },
    { id: "pipeline",      label: "Pipeline",         href: "/pipeline",        icon: "ArrowRight"      },
    { id: "my_applicants", label: "My applicants",    href: "/my-applicants",   icon: "UserCheck",      divBefore: true },
    { id: "settings",      label: "Settings",         href: "/settings",        icon: "Settings"        },
  ],
  doc_officer: [
    { id: "dashboard",     label: "Dashboard",        href: "/dashboard",       icon: "LayoutDashboard" },
    { id: "queue",         label: "Incoming queue",   href: "/queue",           icon: "Inbox"           },
    { id: "pipeline",      label: "Pipeline",         href: "/pipeline",        icon: "ArrowRight"      },
    { id: "my_applicants", label: "My applicants",    href: "/my-applicants",   icon: "UserCheck",      divBefore: true },
    { id: "settings",      label: "Settings",         href: "/settings",        icon: "Settings"        },
  ],
  visa_officer: [
    { id: "dashboard",     label: "Dashboard",        href: "/dashboard",       icon: "LayoutDashboard" },
    { id: "queue",         label: "Incoming queue",   href: "/queue",           icon: "Inbox"           },
    { id: "pipeline",      label: "Pipeline",         href: "/pipeline",        icon: "ArrowRight"      },
    { id: "my_applicants", label: "My applicants",    href: "/my-applicants",   icon: "UserCheck",      divBefore: true },
    { id: "settings",      label: "Settings",         href: "/settings",        icon: "Settings"        },
  ],
  accounts: [
    { id: "dashboard",     label: "Dashboard",        href: "/dashboard",       icon: "LayoutDashboard" },
    { id: "finance",       label: "Finance",          href: "/finance",         icon: "IndianRupee"     },
    { id: "my_applicants", label: "My applicants",    href: "/my-applicants",   icon: "UserCheck",      divBefore: true },
    { id: "settings",      label: "Settings",         href: "/settings",        icon: "Settings"        },
  ],
  student: [
    { id: "dashboard",     label: "My Application",   href: "/dashboard",       icon: "LayoutDashboard" },
    { id: "documents",     label: "Documents",        href: "/documents",       icon: "File"            },
    { id: "settings",      label: "Settings",         href: "/settings",        icon: "Settings"        },
  ],
};
