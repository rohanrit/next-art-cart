"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Plus, Users, Building2, Bell } from "lucide-react";
import { formatDate } from "@/lib/format";
import { stageLabel } from "@/lib/order-workflow";
import { logout } from "@/actions/auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { DashboardNavigation } from "@/components/dashboard-navigation";
import { Modal } from "@/components/modal";

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  due_date: string;
  workflow_stage: string;
};

const NEAR_DEADLINE_DAYS = 7;

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

type DashboardShellProps = {
  children: React.ReactNode;
  email: string;
  name: string;
};

export function DashboardShell({ children, email, name }: DashboardShellProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [deadlineOrders, setDeadlineOrders] = useState<Order[]>([]);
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
    const fetchDeadlineOrders = async () => {
      const { data, error } = await supabase
        .from("orders")
        .select("id, order_number, customer_name, due_date, workflow_stage")
        .neq("workflow_stage", "completed")
        .order("due_date", { ascending: true });
      if (error) {
        console.error("Failed to fetch order deadlines:", error.message);
        setDeadlineOrders([]);
        return;
      }
      setDeadlineOrders((data ?? []) as Order[]);
    };
    void fetchDeadlineOrders();
  }, []);

  const todayIso = isoDate(new Date());
  const nearDeadlineIso = isoDate(addDays(new Date(), NEAR_DEADLINE_DAYS));
  const nearDeadlineCount = deadlineOrders.filter((order) => order.due_date <= nearDeadlineIso).length;

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="brand" href="/dashboard">
          <Image className="brand-mark" src="/theartcart-logo.png" alt="TheArtCart logo" width={34} height={34} priority />
          <span>TheArtCart</span>
        </Link>
        <DashboardNavigation />
      </aside>
      <main className="dashboard-main">
        <header className="dashboard-topbar">
          <Link className="button button-primary topbar-new-lead" href="/enquiry">
            <Plus size={16} strokeWidth={2.3} />
            New lead
          </Link>
          <button
            className="button button-secondary topbar-notifications"
            aria-label="Order deadlines"
            onClick={() => setNotificationOpen(true)}
          >
            <Bell size={16} strokeWidth={2.2} />
            {nearDeadlineCount > 0 ? (
              <span className="notification-badge">{nearDeadlineCount > 99 ? "99+" : nearDeadlineCount}</span>
            ) : null}
          </button>
          <div className="profile-menu" ref={profileRef}>
            <button
              className="profile-trigger"
              type="button"
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              onClick={() => setProfileOpen((open) => !open)}
            >
              <span className="profile-avatar">{initials}</span>
              <span className="profile-name">
                <strong>{name}</strong>
                <small>{email}</small>
              </span>
              <ChevronDown size={15} strokeWidth={2.2} aria-hidden="true" />
            </button>
            {profileOpen ? (
              <div className="profile-dropdown" role="menu">
                <div className="profile-dropdown-heading">
                  <strong>{name}</strong>
                  <small>{email}</small>
                </div>
                <div className="profile-dropdown-divider" />
                <Link href="/dashboard/teams" role="menuitem" onClick={() => setProfileOpen(false)}>
                  <Users size={15} />
                  Teams
                </Link>
                <Link href="/dashboard/organization" role="menuitem" onClick={() => setProfileOpen(false)}>
                  <Building2 size={15} />
                  Organization
                </Link>
                <div className="profile-dropdown-divider" />
                <form action={logout}>
                  <button className="profile-logout" type="submit" role="menuitem"><LogOut size={15} />Sign out</button>
                </form>
              </div>
            ) : null}
          </div>
        </header>
        <Modal
          open={notificationOpen}
          onClose={() => setNotificationOpen(false)}
          title="Order deadlines"
          description={
            deadlineOrders.length > 0
              ? `${deadlineOrders.length} active order${deadlineOrders.length === 1 ? "" : "s"} · nearest deadline first`
              : "No active orders right now."
          }
          ariaLabel="Order deadlines"
        >
          {deadlineOrders.length === 0 ? (
            <div className="grid place-items-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-4 py-10 text-center">
              <p className="m-0 text-[13.5px] font-semibold text-slate-700">No active orders</p>
              <p className="m-0 text-[12px] text-slate-600">Orders will appear here sorted by their deadline.</p>
            </div>
          ) : (
            <ul className="m-0 grid list-none gap-2 p-0">
              {deadlineOrders.map((order) => {
                const overdue = order.due_date < todayIso;
                const nearDeadline = !overdue && order.due_date <= nearDeadlineIso;
                return (
                  <li
                    key={order.id}
                    className={`rounded-xl border p-3.5 ${
                      overdue
                        ? "border-red-100 bg-red-50/60"
                        : nearDeadline
                          ? "border-amber-100 bg-amber-50/60"
                          : "border-slate-200 bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="m-0 text-[13px] font-semibold text-slate-900">
                          {order.order_number} · {order.customer_name}
                        </p>
                        <time className="mt-1 block text-[11.5px] text-slate-600">
                          Due {formatDate(order.due_date)}
                          {overdue ? " · Overdue" : nearDeadline ? " · Near deadline" : ""}
                        </time>
                        <span className="mt-1 block text-[11.5px] text-slate-600">
                          {stageLabel(order.workflow_stage)}
                        </span>
                      </div>
                      <Link
                        href={`/dashboard/orders/${order.id}`}
                        onClick={() => setNotificationOpen(false)}
                        className={`shrink-0 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold transition ${
                          overdue
                            ? "border-red-200 bg-white text-red-700 hover:bg-red-100"
                            : "border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        View order
                      </Link>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Modal>
        <div className="dashboard-content">{children}</div>
      </main>
    </div>
  );
}
