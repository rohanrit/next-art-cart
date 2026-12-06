"use server";

import { z } from "zod";
import { requireStaff } from "@/lib/auth";

export type TeamActionResult = { error?: string };

export async function updateTeamMember(formData: FormData): Promise<TeamActionResult> {
  const memberId = z.uuid().safeParse(String(formData.get("memberId") ?? ""));
  if (!memberId.success) return { error: "Invalid team member." };
  const fullName = String(formData.get("fullName") ?? "").trim();
  const role = String(formData.get("role") ?? "");
  const isActive = formData.get("isActive") === "on";
  if (!fullName) return { error: "Enter the team member name." };
  if (!["admin", "staff"].includes(role)) return { error: "Choose a valid role." };

  const { supabase, user } = await requireStaff();
  const { data: adminRoles } = await supabase
    .from("user_roles")
    .select("role")
    .eq("user_id", user.id)
    .eq("role", "admin");
  if (!adminRoles?.length) return { error: "Only administrators can manage teams." };

  const { error: profileError } = await supabase
    .from("profiles")
    .update({ full_name: fullName, is_active: isActive })
    .eq("id", memberId.data);
  if (profileError) {
    console.error("Could not update team profile.", profileError);
    return { error: "The team member could not be updated." };
  }

  await supabase.from("user_roles").delete().eq("user_id", memberId.data);
  const { error: roleError } = await supabase
    .from("user_roles")
    .insert({ user_id: memberId.data, role });
  if (roleError) {
    console.error("Could not update team role.", roleError);
    return { error: "The profile was updated, but the role could not be changed." };
  }
  return {};
}
