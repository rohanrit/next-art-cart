import { requireStaff } from "@/lib/auth";
import { TeamManager } from "./team-manager";

export const instant = false;

export default async function TeamsPage() {
  const { supabase } = await requireStaff();
  const { data, error } = await supabase
    .from("profiles")
    .select("id,email,full_name,is_active,user_roles(role)")
    .order("full_name", { ascending: true });
  if (error) throw new Error(`Could not load team members: ${error.message}`);

  return (
    <>
      <div className="page-heading"><div><h1>Teams</h1><p>View and manage team member access.</p></div></div>
      <TeamManager members={(data ?? []) as never} />
    </>
  );
}
