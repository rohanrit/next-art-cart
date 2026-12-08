import { Suspense } from "react";
import { io } from "next/cache";
import { DashboardShell } from "./dashboard-shell";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { requireStaff } from "@/lib/auth";

export const instant = false;

export default function DashboardLayout({
  children,
}: Pick<LayoutProps<"/dashboard">, "children">) {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <AuthenticatedDashboardLayout>{children}</AuthenticatedDashboardLayout>
    </Suspense>
  );
}

async function AuthenticatedDashboardLayout({
  children,
}: Pick<LayoutProps<"/dashboard">, "children">) {
  await io();
  const { supabase, user } = await requireStaff();
  const [{ data: profile }, { data: brand }] = await Promise.all([
    supabase
      .from("profiles")
      .select("email,full_name,is_active")
      .eq("id", user.id)
      .maybeSingle(),
    supabase
      .from("business_settings")
      .select("updated_at")
      .eq("id", 1)
      .maybeSingle(),
  ]);

  return (
    <DashboardShell
      email={profile?.email ?? user.email ?? "Team member"}
      name={profile?.full_name || user.email || "Team member"}
      brandVersion={brand?.updated_at ?? null}
    >
      {children}
    </DashboardShell>
  );
}
