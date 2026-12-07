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
      <div className="mb-[14px] flex items-center justify-between gap-4 max-[680px]:flex-col max-[680px]:items-stretch">
        <div><h2>Team members</h2><p>{totalCount} accounts</p></div>
      </div>
      {editing ? (
        <form className="mb-[14px] rounded-[13px] border border-dashboard-border bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,.06)]" action={submit}>
          <input type="hidden" name="memberId" value={editing.id} />
          <div className="grid grid-cols-2 gap-x-[14px] gap-y-0 max-[680px]:grid-cols-1">
            <div className="mb-4 grid gap-[7px]"><label htmlFor="fullName">Full name</label><input className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="fullName" name="fullName" defaultValue={editing.full_name} required /></div>
            <div className="mb-4 grid gap-[7px]"><label htmlFor="role">Role</label><select className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]" id="role" name="role" defaultValue={editing.user_roles[0]?.role ?? "staff"}><option value="admin">Admin</option><option value="staff">Staff</option></select></div>
            <label className="col-span-full flex min-h-10 items-center gap-[9px] rounded-[9px] border border-line px-[10px] py-2 text-[12px] text-[#475467] max-[680px]:col-auto"><input type="checkbox" name="isActive" defaultChecked={editing.is_active} /> Active team member</label>
          </div>
          {error ? <p className="my-[14px] rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">{error}</p> : null}
          <div className="flex gap-[10px] max-[680px]:flex-col max-[680px]:items-stretch">
            <button className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending}>{pending ? "Saving…" : "Save member"}</button>
            <button className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]" type="button" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      ) : null}
      <section className="panel template-panel">
        {members.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left [&_th]:bg-[#e9eef5] [&_th]:px-[14px] [&_th]:py-[11px] [&_th]:text-[10.5px] [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-[0.06em] [&_th]:text-[#344054] [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-[#d5dee9] [&_td]:px-[14px] [&_td]:py-[13px] [&_td]:text-[12.5px] [&_td]:text-[#344054] [&_td:first-child]:font-semibold [&_td:first-child]:text-[#172033] [&_tbody_tr:hover_td]:bg-[#f1f5f9]"><thead><tr><th>Member</th><th>Email</th><th>Role</th><th>Status</th><th /></tr></thead><tbody>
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
        ) : <div className="px-4 py-[30px] text-center text-[12px] leading-[1.6] text-[#475467]">No team members found.</div>}
      </section>
    </>
  );
}
