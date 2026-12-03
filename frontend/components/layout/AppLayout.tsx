"use client";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";
import { useAuthStore } from "@/lib/store";
import { applicantsApi } from "@/lib/api";
import { ROLE_STAGES } from "@/lib/types";
import Sidebar from "@/components/layout/Sidebar";
import Topbar from "@/components/layout/Topbar";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const token = useAuthStore((s) => s.token);
  const profile = useAuthStore((s) => s.profile);

  useEffect(() => {
    if (!token || !profile) router.replace("/login");
  }, [token, profile, router]);

  const { data: queueApplicants = [] } = useQuery({
    queryKey: ["queue-count-global", profile?.id],
    queryFn: async () => {
      if (!profile) return [];
      const myStages = ROLE_STAGES[profile.role] || [];
      if (!myStages.length) return [];
      const res = await applicantsApi.list({ closed: false });
      return (res.data || []).filter(
        (a: any) => myStages.includes(a.current_stage) && !a.stage_assignee_id
      );
    },
    enabled: !!profile,
    refetchInterval: 60_000,
  });

  if (!token || !profile) return null;

  return (
    <div className="flex h-screen overflow-hidden">
      <Sidebar queueCount={queueApplicants.length} />
      <div className="flex-1 flex flex-col overflow-hidden min-w-0">
        <Topbar />
        <main className="flex-1 overflow-y-auto p-5 bg-gray-50">{children}</main>
      </div>
    </div>
  );
}
