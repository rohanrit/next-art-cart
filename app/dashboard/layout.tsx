import { Suspense } from "react";
import { io } from "next/cache";
import { DashboardShell } from "./dashboard-shell";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { requireStaff } from "@/lib/auth";

export const instant = false;

export default function DashboardLayout({
  params,
  children,
}: LayoutProps<"/dashboard">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AuthenticatedDashboardLayout params={params}>{children}</AuthenticatedDashboardLayout>
    </Suspense>
  );
}

async function AuthenticatedDashboardLayout({
  params,
  children,
}: LayoutProps<"/dashboard">) {
  await io();
  const { supabase, user } = await requireStaff();
  const [{ data: profile }, { data: roles }] = await Promise.all([
    supabase
      .from("profiles")
      .select("email,full_name,is_active")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id),
  ]);

  return (
    <DashboardShell
      email={profile?.email ?? user.email ?? "Team member"}
      name={profile?.full_name || user.email || "Team member"}
      isAdmin={Boolean(roles?.some((role) => role.role === "admin"))}
    >
      {children}
    </DashboardShell>
  );
}
