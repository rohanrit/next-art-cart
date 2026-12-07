"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { updateTeamMember, type TeamActionResult } from "./actions";

type TeamMember = {
  id: string;
  email: string;
  full_name: string;
  is_active: boolean;
  user_roles: { role: "admin" | "staff" }[];
};

export function TeamManager({ members, totalCount }: { members: TeamMember[]; totalCount: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<TeamMember | null>(null);
  const [error, setError] = useState("");

  function submit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result: TeamActionResult = await updateTeamMember(formData);
      if (result.error) setError(result.error);
      else {
        setEditing(null);
        router.refresh();
      }
    });
  }

  return (
    <>
      <div className="template-toolbar">
        <div><h2>Team members</h2><p>{totalCount} accounts</p></div>
      </div>
      {editing ? (
        <form className="template-form" action={submit}>
          <input type="hidden" name="memberId" value={editing.id} />
          <div className="form-grid">
            <div className="field"><label htmlFor="fullName">Full name</label><input className="input" id="fullName" name="fullName" defaultValue={editing.full_name} required /></div>
            <div className="field"><label htmlFor="role">Role</label><select className="select" id="role" name="role" defaultValue={editing.user_roles[0]?.role ?? "staff"}><option value="admin">Admin</option><option value="staff">Staff</option></select></div>
            <label className="check-option field-wide"><input type="checkbox" name="isActive" defaultChecked={editing.is_active} /> Active team member</label>
          </div>
          {error ? <p className="form-message form-message-error" role="alert">{error}</p> : null}
          <div className="template-form-actions">
            <button className="button button-primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save member"}</button>
            <button className="button button-quiet" type="button" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      ) : null}
      <section className="panel template-panel">
        {members.length ? (
          <div className="table-wrap">
            <table className="data-table"><thead><tr><th>Member</th><th>Email</th><th>Role</th><th>Status</th><th /></tr></thead><tbody>
              {members.map((member) => (
                <tr key={member.id}>
                  <td>{member.full_name || "Team member"}</td>
                  <td>{member.email}</td>
                  <td>{member.user_roles.map((role) => role.role).join(", ") || "No role"}</td>
                  <td><span className={`status-pill ${member.is_active ? "status-approved" : "status-draft"}`}>{member.is_active ? "Active" : "Inactive"}</span></td>
                  <td><button className="table-link table-action" type="button" onClick={() => setEditing(member)}>Edit</button></td>
                </tr>
              ))}
            </tbody></table>
          </div>
        ) : <div className="empty-state">No team members found.</div>}
      </section>
    </>
  );
}
