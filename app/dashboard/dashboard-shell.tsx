"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown, LogOut, Users, Building2, Bell } from "lucide-react";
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
  brandVersion?: string | null;
};

export function DashboardShell({ children, email, name, brandVersion }: DashboardShellProps) {
  const logoSrc = brandVersion
    ? `/api/branding/logo?v=${encodeURIComponent(brandVersion)}`
    : "/api/branding/logo";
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
    <div className="min-h-screen bg-dashboard-bg">
      <aside className="fixed inset-y-0 left-0 z-[3] flex w-[244px] flex-col border-r border-[var(--dashboard-border)] bg-dashboard-sidebar px-4 py-6 text-white shadow-[8px_0_24px_rgba(15,23,42,.08)] max-[900px]:static max-[900px]:w-auto max-[900px]:border-r-0 max-[900px]:border-b max-[900px]:border-line max-[900px]:px-[18px] max-[900px]:py-[14px]">
        <Link className="inline-flex items-center gap-[10px] text-[17px] font-bold tracking-[-0.03em]" href="/dashboard">
          <Image unoptimized className="block h-[34px] w-[34px] flex-shrink-0 bg-white object-cover" src={logoSrc} alt="TheArtCart logo" width={34} height={34} priority />
          <span>TheArtCart</span>
        </Link>
        <DashboardNavigation />
      </aside>
      <main className="min-h-screen bg-dashboard-bg pb-[50px] ml-[244px] max-[900px]:ml-0 max-[900px]:pb-[35px]">
        <header className="sticky top-0 z-[2] flex min-h-[76px] items-center justify-end gap-2 border-b border-dashboard-border bg-white px-[34px] shadow-[0_4px_18px_rgba(15,23,42,.07)] max-[900px]:min-h-[58px] max-[900px]:px-[18px]">
          <a className="inline-flex min-h-[38px] items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60 mx-3 max-[680px]:mx-0 max-[680px]:px-[10px] max-[680px]:text-[11px]" href="/enquiry" target="_blank" rel="noopener noreferrer">
            Open Enquiry <ArrowRight size={16} strokeWidth={2.2} aria-hidden="true" className="text-gray-100" />
          </a>
          <button
            className="relative inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-[#b8c4d4] bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]"
            aria-label="Order deadlines"
            onClick={() => setNotificationOpen(true)}
          >
            <Bell size={16} strokeWidth={2.2} />
            {nearDeadlineCount > 0 ? (
              <span className="absolute -right-[7px] -top-[7px] grid h-[18px] min-w-[18px] place-items-center rounded-full bg-[#b42318] px-[5px] text-[10px] font-bold leading-none text-white shadow-[0_0_0_2px_#fff]">{nearDeadlineCount > 99 ? "99+" : nearDeadlineCount}</span>
            ) : null}
          </button>
          <div className="relative" ref={profileRef}>
            <button
              className="flex min-h-11 items-center gap-[9px] rounded-[9px] border border-transparent bg-transparent px-[7px] py-[5px] hover:border-dashboard-border hover:bg-[#f8fafc] max-[680px]:gap-[3px] max-[680px]:p-1"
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
        <div className="mx-auto max-w-[1240px] px-[34px] pt-[30px] max-[900px]:px-[18px]">{children}</div>
      </main>
    </div>
  );
}
