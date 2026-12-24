"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown, LogOut, Users, Building2, Bell, Menu, PanelLeftClose, X } from "lucide-react";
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
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(false);
  const pathname = usePathname();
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
      if (event.key === "Escape") {
        setProfileOpen(false);
        setMobileNavOpen(false);
      }
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

  useEffect(() => {
    const stored = window.localStorage.getItem("dashboard-sidebar-collapsed");
    if (stored === "true") setSidebarCollapsed(true);
    const media = window.matchMedia("(max-width: 900px)");
    const syncViewport = () => {
      setIsMobile(media.matches);
      if (!media.matches) setMobileNavOpen(false);
    };
    syncViewport();
    media.addEventListener("change", syncViewport);
    return () => media.removeEventListener("change", syncViewport);
  }, []);

  useEffect(() => {
    setMobileNavOpen(false);
    setProfileOpen(false);
  }, [pathname]);

  function toggleSidebar() {
    if (window.matchMedia("(max-width: 900px)").matches) {
      setMobileNavOpen((open) => !open);
      return;
    }
    setSidebarCollapsed((collapsed) => {
      const next = !collapsed;
      window.localStorage.setItem("dashboard-sidebar-collapsed", String(next));
      return next;
    });
  }

  const showCollapsed = sidebarCollapsed && !isMobile;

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
      {mobileNavOpen ? (
        <button
          className="fixed inset-0 z-8 bg-slate-950/45 backdrop-blur-[2px] transition-opacity duration-300 tablet-plus:hidden"
          aria-label="Close navigation"
          type="button"
          onClick={() => setMobileNavOpen(false)}
        />
      ) : null}
      <aside
        className={`fixed bottom-3 left-3 top-3 z-10 flex flex-col overflow-hidden rounded-2xl border border-white/10 bg-dashboard-sidebar text-white shadow-drawer transition-[width,transform] duration-300 ease-out max-tablet:bottom-2 max-tablet:left-2 max-tablet:top-2 max-tablet:w-61 max-tablet:-translate-x-[110%] ${
          sidebarCollapsed ? "w-18" : "w-61"
        } ${mobileNavOpen ? "max-tablet:translate-x-0" : ""}`}
      >
        <div className="flex shrink-0 items-center justify-between gap-2 px-4 pb-4 pt-5 max-tablet:justify-between">
          <Link
            className={`inline-flex items-center gap-2.5 text-17 font-bold tracking-n3 ${showCollapsed ? "justify-center" : ""}`}
            href="/dashboard"
            onClick={() => setMobileNavOpen(false)}
          >
            <Image unoptimized className="block h-8.5 w-8.5 flex-shrink-0 rounded-lg bg-white object-cover" src={logoSrc} alt="TheArtCart logo" width={34} height={34} priority />
            {!showCollapsed ? <span className="truncate">TheArtCart</span> : null}
          </Link>
          <button
            className="hidden rounded-lg p-1.5 text-slate-350 transition hover:bg-white/10 hover:text-white max-tablet:inline-flex"
            type="button"
            aria-label="Close navigation"
            onClick={() => setMobileNavOpen(false)}
          >
            <X size={17} />
          </button>
        </div>
        <div className="flex-1 overflow-x-hidden overflow-y-auto px-3 pb-5 max-tablet:px-4">
          <DashboardNavigation collapsed={showCollapsed} onNavigate={() => setMobileNavOpen(false)} />
        </div>
      </aside>
      <main
        className={`min-h-screen bg-dashboard-bg pb-12.5 transition-[margin] duration-300 ease-out max-tablet:ml-0 max-tablet:pb-8.75 ${
          sidebarCollapsed ? "ml-21" : "ml-64"
        }`}
      >
        <header className="sticky top-0 z-5 px-3 pt-3 max-tablet:px-2 max-tablet:pt-2">
          <div className="flex min-h-18 items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-white/95 px-4 shadow-card backdrop-blur-md max-tablet:min-h-15 max-tablet:px-3">
            <div className="flex min-w-0 items-center gap-2">
              <button
                className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-slate-200 bg-slate-50 text-slate-600 transition duration-200 hover:border-brand hover:bg-brand-100 hover:text-brand"
                type="button"
                aria-label="Toggle navigation"
                aria-expanded={isMobile ? mobileNavOpen : !sidebarCollapsed}
                onClick={toggleSidebar}
              >
                {mobileNavOpen ? (
                  <X size={18} strokeWidth={2.2} aria-hidden="true" />
                ) : showCollapsed ? (
                  <Menu size={18} strokeWidth={2.2} aria-hidden="true" />
                ) : (
                  <PanelLeftClose size={18} strokeWidth={2.2} aria-hidden="true" />
                )}
              </button>
              <span className="truncate text-sm tracking-n1 text-slate-450 max-mobile:hidden">
                Page: {pathname.replace(/^\/dashboard/, "") || "/"}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <a className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-transparent bg-brand px-4 text-13 font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 max-mobile:px-3 max-mobile:text-11" href="/enquiry" target="_blank" rel="noopener noreferrer">
                <span className="max-xs:hidden">Open Enquiry</span>
                <span className="hidden max-xs:inline">Enquiry</span>
                <ArrowRight size={15} strokeWidth={2.2} aria-hidden="true" />
              </a>
              <button
                className="relative inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition duration-150 hover:border-slate-275 hover:bg-slate-50"
                aria-label="Unattended leads"
                onClick={() => setNotificationOpen(true)}
              >
                <Bell size={17} strokeWidth={2.2} />
                {unattendedLeads.length > 0 ? (
                  <span className="absolute -right-1.5 -top-1.5 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-red-600 px-1.25 text-10 font-bold leading-none text-white shadow-ring-white">{unattendedLeads.length > 99 ? "99+" : unattendedLeads.length}</span>
                ) : null}
              </button>
            <div className="relative" ref={profileRef}>
              <button
                className="flex min-h-11 items-center gap-2.25 rounded-9  border border-indigo-50 bg-transparent px-1.75 py-1.25 hover:border-dashboard-border hover:bg-slate-50 max-mobile:gap-0.75 max-mobile:p-1"
                type="button"
                aria-expanded={profileOpen}
                aria-haspopup="menu"
                onClick={() => setProfileOpen((open) => !open)}
              >
                <span className="grid h-8.5 w-8.5 place-items-center rounded-full bg-indigo-50 text-11 font-extrabold text-indigo-600">{initials}</span>
                <span className="grid max-w-37.5 text-left max-mobile:hidden">
                  <strong>{name}</strong>
                  <small>{email}</small>
                </span>
                <ChevronDown size={15} strokeWidth={2.2} aria-hidden="true" />
              </button>
              {profileOpen ? (
                <div className="absolute right-0 top-[calc(100%+8px)] z-20 w-55 overflow-hidden rounded-xl border border-dashboard-border bg-white shadow-xl max-mobile:fixed max-mobile:right-3 max-mobile:top-21.5" role="menu">
                  <div className="grid gap-0.75 px-3.5 pb-2.5 pt-3.25">
                    <strong>{name}</strong>
                    <small>{email}</small>
                  </div>
                  <div className="h-px bg-slate-175" />
                  <Link className="flex items-center gap-2.25 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50" href="/dashboard/teams" role="menuitem" onClick={() => setProfileOpen(false)}>
                    <Users size={15} />
                    Teams
                  </Link>
                  <Link className="flex items-center gap-2.25 px-3.5 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50" href="/dashboard/organization" role="menuitem" onClick={() => setProfileOpen(false)}>
                    <Building2 size={15} />
                    Organization
                  </Link>
                  <div className="h-px bg-slate-175" />
                  <form action={logout}>
                    <button className="flex w-full items-center gap-2.25 border-0 bg-white px-3.5 py-2.5 text-left text-xs font-bold text-red-600 hover:bg-red-50" type="submit" role="menuitem"><LogOut size={15} />Sign out</button>
                  </form>
                </div>
              ) : null}
            </div>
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
              <p className="m-0 text-13.5 font-semibold text-slate-700">No unattended leads</p>
              <p className="m-0 text-xs text-slate-600">New leads will appear here as soon as they arrive.</p>
            </div>
          ) : (
            <ul className="m-0 grid list-none gap-2 p-0">
              {unattendedLeads.map((lead) => (
                <li key={lead.id} className="flex items-start justify-between gap-3 rounded-xl border border-slate-200 bg-white p-3.5">
                  <div className="min-w-0">
                    <p className="m-0 text-13 font-semibold text-slate-900">
                      {lead.enquiry_number} · {lead.name}
                    </p>
                    <p className="m-0 mt-1 text-11.5 text-slate-600">
                      Needed by {formatDate(lead.target_date)} ·{" "}
                      <span
                        className={`inline-flex items-center rounded-full border px-2.25 py-1.25 text-10.5 font-extrabold capitalize ${lead.status === "approved" || lead.status === "completed" ? "border-emerald-300 bg-emerald-100 text-emerald-800" : lead.status === "submitted" || lead.status === "new" ? "border-blue-300 bg-blue-100 text-blue-700" : lead.status === "rejected" ? "border-red-200 bg-red-100 text-red-700" : lead.status === "draft" || lead.status === "open" ? "border-amber-300 bg-amber-100 text-orange-700" : "border-transparent bg-slate-125 text-slate-700"}`}
                      >
                        {lead.status}
                      </span>
                    </p>
                  </div>
                  {lead.orders && lead.orders.length > 0 ? (
                    <Link
                      className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-11 font-semibold text-slate-700 transition hover:bg-slate-100"
                      href={`/dashboard/orders/${lead.orders[0].id}`}
                      onClick={() => setNotificationOpen(false)}
                    >
                      View order
                    </Link>
                  ) : (
                    <Link
                      className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-11 font-semibold text-slate-700 transition hover:bg-slate-100"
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
        <div className="mx-auto max-w-310 px-8.5 pt-7.5 max-tablet:px-4.5">{children}</div>
      </main>
    </div>
  );
}
