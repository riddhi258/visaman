"use client";
import { usePathname, useRouter } from "next/navigation";
import { useEffect } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/lib/store";
import { applicantsApi } from "@/lib/api";
import { ROLE_STAGES } from "@/lib/types";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";

const AUTH_ROUTES = ["/login", "/onboarding"];

export default function ConditionalLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const profile = useAuthStore((s) => s.profile);

  const isAuthPage = AUTH_ROUTES.some((r) => pathname.startsWith(r));

  // Redirect to login if not authenticated on protected pages
  useEffect(() => {
    if (!isAuthPage && (!token || !profile)) {
      router.replace("/login");
    }
  }, [token, profile, isAuthPage, router]);

  // Queue count for sidebar badge
  const { data: queueCount = 0 } = useQuery({
    queryKey: ["queue-count", profile?.id],
    queryFn: async () => {
      if (!profile) return 0;
      const myStages = ROLE_STAGES[profile.role] || [];
      if (!myStages.length) return 0;
      const res = await applicantsApi.list({ closed: false });
      return (res.data || []).filter(
        (a: any) => myStages.includes(a.current_stage) && !a.stage_assignee_id
      ).length;
    },
    enabled: !!profile && !isAuthPage,
    refetchInterval: 60_000,
  });

  // Auth pages — no sidebar/topbar
  if (isAuthPage) return <>{children}</>;

  // Not yet authenticated — don't flash content
  if (!token || !profile) return null;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar queueCount={queueCount} />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Topbar />
        <main className="flex-1 overflow-y-auto p-5 bg-gray-50">
          {children}
        </main>
      </div>
    </div>
  );
}
