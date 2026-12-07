"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type LoginState = {
  error?: string;
};

const loginSchema = z.object({
  email: z.email(),
  password: z.string().min(1, "Enter your password."),
});

export async function login(
  _previousState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter a valid email and password." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithPassword(parsed.data);

  if (error || !data.user) {
    console.error("Staff sign-in failed.", error);
    return { error: "We couldn't sign you in. Check your email and password." };
  }

  const { data: roles, error: roleError } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", data.user.id)
    .in("role", ["admin", "staff"]);

  if (roleError) {
    console.error("Could not verify staff role after sign-in.", roleError);
    return { error: "Your account was signed in, but dashboard access could not be verified." };
  }

  if (!roles?.length) {
    const { error: signOutError } = await supabase.auth.signOut();
    if (signOutError) {
      console.error("Could not sign out an account without a staff role.", signOutError);
    }
    return { error: "This account does not have team dashboard access." };
  }

  const { error: notificationError } = await supabase.rpc("log_dashboard_access");
  if (notificationError) {
    console.error("Could not record dashboard access.", notificationError);
  }
  redirect(notificationError ? "/dashboard?notificationError=1" : "/dashboard");
}

export async function logout() {
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signOut();
  if (error) {
    throw new Error(`Could not sign out: ${error.message}`);
  }
  redirect("/login");
}
