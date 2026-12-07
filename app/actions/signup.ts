"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export type SignupState = {
  error?: string;
};

const signupSchema = z.object({
  email: z.email(),
  password: z.string().min(6, "Password must be at least 6 characters."),
  full_name: z.string().min(1, "Full name is required"),
});

export async function signup(
  _previousState: SignupState,
  formData: FormData
): Promise<SignupState> {
  const parsed = signupSchema.safeParse({
    email: String(formData.get("email") ?? "").trim(),
    password: String(formData.get("password") ?? ""),
    full_name: String(formData.get("full_name") ?? "").trim(),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "Enter valid sign-up details." };
  }

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email: parsed.data.email,
    password: parsed.data.password,
    options: {
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/callback`,
    },
  });

  if (error) {
    console.error("Sign up failed.", error);
    return { error: error.message || "Sign up failed. Please try again." };
  }

  if (!data.user) {
    return { error: "Sign up failed. No user created." };
  }

  // Activate user: create profile and assign staff role using service role
  const admin = createSupabaseAdminClient();
  const { error: profileError } = await admin.from("profiles").upsert(
    {
      id: data.user.id,
      email: parsed.data.email,
      full_name: parsed.data.full_name,
      is_active: true,
    },
    { onConflict: "id" }
  );

  if (profileError) {
    console.error("Failed to create profile.", profileError);
    await supabase.auth.signOut();
    return { error: "Failed to create user profile. Please try again." };
  }

  const { error: roleError } = await admin.from("user_roles").upsert(
    {
      user_id: data.user.id,
      role: "staff",
    },
    { onConflict: "user_id,role" }
  );

  if (roleError) {
    console.error("Failed to create user role.", roleError);
    await admin.from("profiles").delete().eq("id", data.user.id);
    await supabase.auth.signOut();
    return { error: "Failed to assign user role. Please try again." };
  }

  redirect("/login");
}
