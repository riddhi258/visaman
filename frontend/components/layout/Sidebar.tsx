"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Globe, LayoutDashboard, UserPlus, ArrowRight, UsersRound,
  IndianRupee, BarChart2, Users, UserCheck, Settings, Inbox,
  File, LogOut, UserRoundPlus,
} from "lucide-react";
import { useAuthStore } from "@/lib/store";
import { ROLE_NAV, ROLE_META, getInitials, cn } from "@/lib/utils";

const ICON_MAP: Record<string, React.ElementType> = {
  LayoutDashboard, UserPlus, ArrowRight, UsersRound,
  IndianRupee, BarChart2, Globe, Users, UserCheck,
  Settings, Inbox, File, LogOut, UserRoundPlus,
};

interface SidebarProps {
  queueCount?: number;
}

export default function Sidebar({ queueCount = 0 }: SidebarProps) {
  const pathname = usePathname();
  const profile = useAuthStore((s) => s.profile);
  const clearAuth = useAuthStore((s) => s.clearAuth);

  if (!profile) return null;

  const navItems = ROLE_NAV[profile.role] || [];
  const roleMeta = ROLE_META[profile.role];

  return (
    <aside className="w-[215px] flex-shrink-0 bg-white border-r border-gray-100 flex flex-col h-full">
      {/* Logo */}
      <div className="px-4 py-4 border-b border-gray-100 flex items-center gap-2.5">
        <div className="w-8 h-8 bg-brand-600 rounded-lg flex items-center justify-center flex-shrink-0">
          <Globe className="text-white" size={15} />
        </div>
        <div>
          <div className="text-[14px] font-semibold text-gray-900 tracking-tight leading-none">
            VISMAN
          </div>
          <div className="text-[10px] text-gray-400 mt-0.5">Visa Management</div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 p-2 overflow-y-auto">
        {navItems.map((item) => {
          const Icon = ICON_MAP[item.icon] || LayoutDashboard;
          const isActive = pathname === item.href || pathname.startsWith(item.href + "/");

          return (
            <div key={item.id}>
              {item.divBefore && (
                <div className="h-px bg-gray-100 my-1.5 mx-1" />
              )}
              <Link
                href={item.href}
                className={cn("nav-btn", isActive && "active")}
              >
                <Icon size={15} className="flex-shrink-0" />
                <span className="flex-1">{item.label}</span>
                {item.id === "queue" && queueCount > 0 && (
                  <span className="flex items-center justify-center w-4 h-4 rounded-full bg-red-500 text-white text-[9px] font-bold">
                    {queueCount}
                  </span>
                )}
              </Link>
            </div>
          );
        })}
      </nav>

      {/* User info */}
      <div className="p-2 border-t border-gray-100">
        <div className="flex items-center gap-2.5 px-3 py-2 rounded-lg">
          {/* Avatar */}
          <div
            className="avatar w-8 h-8 text-[11px] flex-shrink-0"
            style={{
              background: roleMeta.bg,
              color: roleMeta.color,
              borderColor: roleMeta.color + "44",
            }}
          >
            {getInitials(profile.full_name)}
          </div>
          <div className="flex-1 min-w-0">
            <div className="text-[12px] font-medium text-gray-900 truncate">
              {profile.full_name}
            </div>
            <div className="text-[10px] text-gray-400 truncate">
              {roleMeta.label}
            </div>
          </div>
          <button
            onClick={clearAuth}
            className="p-1.5 rounded-lg text-gray-400 hover:text-red-500 hover:bg-red-50 transition-colors"
            title="Sign out"
          >
            <LogOut size={13} />
          </button>
        </div>
      </div>
    </aside>
  );
}
