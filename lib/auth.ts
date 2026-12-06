import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function requireStaff() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    redirect("/login");
  }

  const { data: roles, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .in("role", ["admin", "staff"]);

  if (roleError) {
    throw new Error(`Could not verify staff access: ${roleError.message}`);
  }

  if (!roles?.length) {
    redirect("/login");
  }

  return { supabase, user: data.user };
}

export async function getStaffSession() {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getUser();

  if (error || !data.user) {
    return { supabase, user: null, isStaff: false };
  }

  const { data: roles, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .in("role", ["admin", "staff"]);

  return {
    supabase,
    user: data.user,
    isStaff: !roleError && Boolean(roles?.length),
  };
}
