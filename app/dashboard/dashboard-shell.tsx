"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, LogOut, Users, Building2, Bell } from "lucide-react";
import { formatDate } from "@/lib/format";
import { logout } from "@/actions/auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { DashboardNavigation } from "@/components/dashboard-navigation";
import { Modal } from "@/components/modal";

type Lead = {
  id: string;
  enquiry_number: string;
  name: string;
  email: string;
  status: string;
  target_date: string;
  orders: { id: string }[] | null;
};

type DashboardShellProps = {
  children: React.ReactNode;
  email: string;
  name: string;
  brandVersion?: string | null;
};

export function DashboardShell({ children, email, name, brandVersion }: DashboardShellProps) {
  const logoSrc = brandVersion
    ? `/api/branding/logo?v=${encodeURIComponent(brandVersion)}`
    : "/api/branding/logo";
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [unattendedLeads, setUnattendedLeads] = useState<Lead[]>([]);
  const profileRef = useRef<HTMLDivElement>(null);
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("") || "TM";

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!profileRef.current?.contains(event.target as Node)) setProfileOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setProfileOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const fetchUnattendedLeads = async () => {
      const { data, error } = await supabase
        .from("leads")
        .select("id, enquiry_number, name, email, status, target_date, orders(id)")
        .eq("status", "new")
        .order("created_at", { ascending: false });
      if (error) {
        console.error("Failed to fetch unattended leads:", error.message);
        setUnattendedLeads([]);
        return;
      }
      setUnattendedLeads((data ?? []) as Lead[]);
    };
    void fetchUnattendedLeads();
    const handleRefresh = () => void fetchUnattendedLeads();
    window.addEventListener("unattended-leads:refresh", handleRefresh);
    return () => window.removeEventListener("unattended-leads:refresh", handleRefresh);
  }, []);

  return (
    <div className="min-h-screen bg-dashboard-bg">
      <aside className="fixed inset-y-0 left-0 z-[3] flex w-[244px] p-1  max-[900px]:static max-[900px]:w-auto max-[900px]:px-[18px] max-[900px]:py-[14px]">
        <div className="flex w-[244px] flex-col border-r border-[var(--dashboard-border)] rounded-2xl bg-dashboard-sidebar px-4 py-6 text-white shadow-[8px_0_24px_rgba(15,23,42,.08)] max-[900px]:static max-[900px]:w-auto max-[900px]:border-r-0 max-[900px]:border-b max-[900px]:border-line max-[900px]:px-[18px] max-[900px]:py-[14px]">
          <Link className="inline-flex items-center gap-[10px] text-[17px] font-bold tracking-[-0.03em]" href="/dashboard">
            <Image unoptimized className="block h-[34px] w-[34px] flex-shrink-0 bg-white object-cover" src={logoSrc} alt="TheArtCart logo" width={34} height={34} priority />
            <span>TheArtCart</span>
          </Link>
          <DashboardNavigation />
        </div>
      </aside>
      <main className="min-h-screen bg-dashboard-bg pb-[50px] ml-[244px] max-[900px]:ml-0 max-[900px]:pb-[35px]">
        <header className="sticky top-0 z-[2] p-1 max-[900px]:min-h-[58px] max-[900px]:px-[18px]">
          <div className="flex min-h-[76px] items-center justify-end gap-2 border-b border-dashboard-border rounded-2xl bg-white px-[34px] shadow-[0_4px_18px_rgba(15,23,42,.07)] max-[900px]:min-h-[58px] max-[900px]:px-[18px]">
            <a className="inline-flex min-h-[38px] items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60 mx-3 max-[680px]:mx-0 max-[680px]:px-[10px] max-[680px]:text-[11px]" href="/enquiry" target="_blank" rel="noopener noreferrer">
              Open Enquiry <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" className="text-gray-100" />
            </a>
            <button
              className="relative inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-[#b8c4d4] bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]"
              aria-label="Unattended leads"
              onClick={() => setNotificationOpen(true)}
            >
              <Bell size={16} strokeWidth={2.2} />
              {unattendedLeads.length > 0 ? (
                <span className="absolute -right-[7px] -top-[7px] grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#b42318] px-[5px] text-[10px] font-bold leading-none text-white shadow-[0_0_0_2px_#fff]">{unattendedLeads.length > 99 ? "99+" : unattendedLeads.length}</span>
              ) : null}
            </button>
            <div className="relative" ref={profileRef}>
              <button
                className="flex min-h-11 items-center gap-[9px] rounded-[9px]  border border-[#eef2ff] bg-transparent px-[7px] py-[5px] hover:border-dashboard-border hover:bg-[#f8fafc] max-[680px]:gap-[3px] max-[680px]:p-1"
                type="button"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                onClick={() => setProfileOpen((open) => !open)}
              >
                <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-[#eef2ff] text-[11px] font-extrabold text-[#4f46e5]">{initials}</span>
                <span className="grid max-w-[150px] text-left max-[680px]:hidden">
                  <strong>{name}</strong>
                  <small>{email}</small>
                </span>
                <ChevronDown size={15} strokeWidth={2.2} aria-hidden="true" />
              </button>
              {profileOpen ? (
                <div className="absolute right-0 top-[calc(100%+8px)] z-20 w-[220px] overflow-hidden rounded-xl border border-dashboard-border bg-white shadow-[0_18px_45px_#1822301f] max-[680px]:fixed max-[680px]:right-3 max-[680px]:top-[66px]" role="menu">
                  <div className="grid gap-[3px] px-[14px] pb-[10px] pt-[13px]">
                    <strong>{name}</strong>
                    <small>{email}</small>
                  </div>
                  <div className="h-px bg-[#edf0f4]" />
                  <Link className="flex items-center gap-[9px] px-[14px] py-[10px] text-[12px] font-semibold text-slate-700 transition hover:bg-slate-50" href="/dashboard/teams" role="menuitem" onClick={() => setProfileOpen(false)}>
                    <Users size={15} />
                    Teams
                  </Link>
                  <Link className="flex items-center gap-[9px] px-[14px] py-[10px] text-[12px] font-semibold text-slate-700 transition hover:bg-slate-50" href="/dashboard/organization" role="menuitem" onClick={() => setProfileOpen(false)}>
                    <Building2 size={15} />
                    Organization
                  </Link>
                  <div className="h-px bg-[#edf0f4]" />
                  <form action={logout}>
                    <button className="flex w-full items-center gap-[9px] border-0 bg-white px-[14px] py-[10px] text-left text-[12px] font-bold text-[#b42318] hover:bg-[#fff1f0]" type="submit" role="menuitem"><LogOut size={15} />Sign out</button>
                  </form>
                </div>
              ) : null}
            </div>
          </div>
        </header>
        <Modal
          open={notificationOpen}
          onClose={() => setNotificationOpen(false)}
          title="Unattended leads"
          description={
            unattendedLeads.length > 0
              ? `${unattendedLeads.length} new lead${unattendedLeads.length === 1 ? "" : "s"} awaiting attention · newest first`
              : "No unattended leads right now."
          }
          ariaLabel="Unattended leads"
        >
          {unattendedLeads.length === 0 ? (
            <div className="grid place-items-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
              <p className="m-0 text-[13.5px] font-semibold text-slate-700">No unattended leads</p>
              <p className="m-0 text-[12px] text-slate-600">New leads will appear here as soon as they arrive.</p>
            </div>
          ) : (
            <ul className="m-0 grid list-none gap-2 p-0">
              {unattendedLeads.map((lead) => (
                <li key={lead.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="min-w-0">
                    <p className="m-0 text-[13px] font-semibold text-slate-900">
                      {lead.enquiry_number} · {lead.name}
                    </p>
                    <p className="m-0 mt-1 text-[11.5px] text-slate-600">
                      Needed by {formatDate(lead.target_date)} ·{" "}
                      <span
                        className={`inline-flex items-center rounded-full border px-[9px] py-[5px] text-[10.5px] font-extrabold capitalize ${lead.status === "approved" || lead.status === "completed" ? "border-[#75e0a7] bg-[#d1fadf] text-[#05603a]" : lead.status === "submitted" || lead.status === "new" ? "border-[#93c5fd] bg-[#dbeafe] text-[#1d4ed8]" : lead.status === "rejected" ? "border-[#fda29b] bg-[#fee4e2] text-[#912018]" : lead.status === "draft" || lead.status === "open" ? "border-[#fec84b] bg-[#fef0c7] text-[#93370d]" : "border-transparent bg-[#f2f4f7] text-[#344054]"}`}
                      >
                        {lead.status}
                      </span>
                    </p>
                  </div>
                  {lead.orders && lead.orders.length > 0 ? (
                    <Link
                      className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
                      href={`/dashboard/orders/${lead.orders[0].id}`}
                      onClick={() => setNotificationOpen(false)}
                    >
                      View order
                    </Link>
                  ) : (
                    <Link
                      className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
                      href={`/dashboard/quotations/new?lead=${lead.id}`}
                      onClick={() => setNotificationOpen(false)}
                    >
                      Create quote
                    </Link>
                  )}
                </li>
              ))}
            </ul>
          )}
        </Modal>
        <div className="mx-auto max-w-[1240px] px-[34px] pt-[30px] max-[900px]:px-[18px]">{children}</div>
      </main>
    </div>
  );
}
