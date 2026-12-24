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

export function TeamManager({ members, hasFilters }: { members: TeamMember[]; hasFilters: boolean }) {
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
      {editing ? (
        <form className="mb-3.5 rounded-13 border border-dashboard-border bg-white p-5 shadow-card" action={submit}>
          <input type="hidden" name="memberId" value={editing.id} />
          <div className="grid grid-cols-2 gap-x-3.5 gap-y-0 max-mobile:grid-cols-1">
            <div className="mb-4"><label htmlFor="fullName">Full name</label><input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="fullName" name="fullName" defaultValue={editing.full_name} required /></div>
            <div className="mb-4"><label htmlFor="role">Role</label><select className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="role" name="role" defaultValue={editing.user_roles[0]?.role ?? "staff"}><option value="admin">Admin</option><option value="staff">Staff</option></select></div>
            <label className="col-span-full mb-0 flex min-h-10 items-center gap-2.25 rounded-9 border border-line px-2.5 py-2 text-xs text-slate-600 max-mobile:col-auto"><input type="checkbox" name="isActive" defaultChecked={editing.is_active} /> Active team member</label>
          </div>
          {error ? <p className="my-3.5 rounded-9 bg-red-50 px-3.25 py-2.75 text-xs leading-normal text-red-600" role="alert">{error}</p> : null}
          <div className="flex gap-2.5 max-mobile:flex-col max-mobile:items-stretch">
            <button className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending}>{pending ? "Saving…" : "Save member"}</button>
            <button className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-line bg-white px-4.25 text-sm font-bold text-slate-700 transition duration-150 hover:bg-slate-75" type="button" onClick={() => setEditing(null)}>Cancel</button>
          </div>
        </form>
      ) : null}
      <section className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card">
        {members.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left [&_th]:bg-slate-225 [&_th]:px-3.5 [&_th]:py-2.75 [&_th]:text-10.5 [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-6 [&_th]:text-slate-700 [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-slate-275 [&_td]:px-3.5 [&_td]:py-3.25 [&_td]:text-12.5 [&_td]:text-slate-700 [&_td:first-child]:font-semibold [&_td:first-child]:text-slate-900 [&_tbody_tr:hover_td]:bg-slate-100">
              <thead>
                <tr>
                  <th>Member</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {members.map((member) => (
                  <tr key={member.id}>
                    <td>{member.full_name || "Team member"}</td>
                    <td>{member.email}</td>
                    <td>
                      <div className="flex flex-wrap gap-1.5">
                        {member.user_roles.length ? (
                          member.user_roles.map((entry) => (
                            <span
                              key={entry.role}
                              className={`inline-flex items-center rounded-full border px-2.25 py-1.25 text-10.5 font-extrabold capitalize ${entry.role === "admin" ? "border-indigo-200 bg-indigo-50 text-indigo-700" : "border-slate-300 bg-slate-50 text-slate-600"}`}
                            >
                              {entry.role}
                            </span>
                          ))
                        ) : (
                          <span className="text-slate-600">No role</span>
                        )}
                      </div>
                    </td>
                    <td>
                      <span className={`inline-flex items-center rounded-full border px-2.25 py-1.25 text-10.5 font-extrabold capitalize ${member.is_active ? "border-emerald-300 bg-emerald-100 text-emerald-800" : "border-amber-300 bg-amber-100 text-orange-700"}`}>
                        {member.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td>
                      <button className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-11.5 font-semibold text-slate-700 transition hover:bg-slate-100" type="button" onClick={() => setEditing(member)}>
                        Edit
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-4 py-7.5 text-center text-xs leading-1.6 text-slate-600">
            {hasFilters ? "No team members match the selected filters." : "No team members found."}
          </div>
        )}
      </section>
    </>
  );
}
