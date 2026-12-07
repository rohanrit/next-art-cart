"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Plus, Users, Building2, Package, FileText, Bell } from "lucide-react";
import { formatDate, formatDateTime } from "@/lib/format";
import { logout } from "@/actions/auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { DashboardNavigation } from "@/components/dashboard-navigation";
import { MediaLibraryModal } from "@/components/media-library-modal";
import { Modal } from "@/components/modal";

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  due_date: string;
  workflow_stage: string;
  workflow_substep: string | null;
};

type Notification = {
  id: string;
  event_type: string | null;
  message: string;
  metadata: Record<string, unknown> | null;
  created_at: string;
  read_at: string | null;
};

function notificationHref(notification: Notification): { href: string; label: string } | null {
  const meta = notification.metadata ?? {};
  const orderId = typeof meta.orderId === "string" ? meta.orderId : null;
  const quotationId = typeof meta.quotationId === "string" ? meta.quotationId : null;
  const leadId = typeof meta.leadId === "string" ? meta.leadId : null;
  if (orderId) return { href: `/dashboard/orders/${orderId}`, label: "View order" };
  if (quotationId) return { href: `/dashboard/quotations/${quotationId}`, label: "View quotation" };
  if (leadId) return { href: `/dashboard/leads`, label: "View enquiries" };
  return null;
}

type DashboardShellProps = {
  children: React.ReactNode;
  email: string;
  name: string;
  isAdmin: boolean;
};

export function DashboardShell({ children, email, name, isAdmin }: DashboardShellProps) {
  const [profileOpen, setProfileOpen] = useState(false);
  const [galleryOpen, setGalleryOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [missedDeadlineOrders, setMissedDeadlineOrders] = useState<Order[]>([]);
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
    const fetchNotifications = async () => {
      const [unreadResult, listResult] = await Promise.all([
        supabase
          .from("admin_notifications")
          .select("*", { count: "exact", head: true })
          .is("read_at", null),
        supabase
          .from("admin_notifications")
          .select("id, event_type, message, metadata, created_at, read_at")
          .order("created_at", { ascending: false })
          .limit(20),
      ]);
      if (unreadResult.error) {
        console.error("Failed to fetch unread notifications:", unreadResult.error.message);
      } else {
        setUnreadCount(unreadResult.count ?? 0);
      }
      if (listResult.error) {
        console.error("Failed to fetch notifications:", listResult.error.message);
        return;
      }
      setNotifications((listResult.data ?? []) as Notification[]);
    };
    void fetchNotifications();
  }, []);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();
    const checkMissedDeadlines = async () => {
      const { data: orders, error } = await supabase
        .from("orders")
        .select("id, order_number, customer_name, due_date, workflow_stage, workflow_substep")
        .lt("due_date", new Date().toISOString().slice(0, 10))
        .neq("workflow_stage", "completed");
      if (error) {
        console.error("Failed to check missed deadlines:", error.message ?? error);
        setMissedDeadlineOrders([]);
        return;
      }
      setMissedDeadlineOrders(orders ?? []);
    };
    checkMissedDeadlines();
  }, []);

  return (
    <div className="dashboard-layout">
      <aside className="dashboard-sidebar">
        <Link className="brand" href="/dashboard">
          <img className="brand-mark" src="/theartcart-logo.png" alt="TheArtCart logo" width={34} height={34} />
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
            className="button button-secondary topbar-media-gallery"
            type="button"
            aria-label="Media gallery"
            onClick={() => setGalleryOpen(true)}
          >
            <FileText size={16} strokeWidth={2.2} />
            Media gallery
          </button>
          <button
            className="button button-secondary topbar-notifications"
            aria-label="Notifications"
            onClick={() => setNotificationOpen(true)}
          >
            <Bell size={16} strokeWidth={2.2} />
            {unreadCount > 0 ? (
              <span className="notification-badge">{unreadCount > 99 ? "99+" : unreadCount}</span>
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
          title="Notifications"
          description={
            notifications.length + missedDeadlineOrders.length > 0
              ? `${notifications.length + missedDeadlineOrders.length} item${notifications.length + missedDeadlineOrders.length === 1 ? "" : "s"} need your attention`
              : "You're all caught up."
          }
          ariaLabel="Notifications"
        >
          {notifications.length + missedDeadlineOrders.length === 0 ? (
            <div className="grid place-items-center gap-1 rounded-xl border border-dashed border-slate-200 bg-slate-50 px-4 py-10 text-center">
              <p className="m-0 text-[13px] font-semibold text-slate-600">No notifications</p>
              <p className="m-0 text-[11.5px] text-slate-400">New activity will appear here.</p>
            </div>
          ) : (
            <div className="grid gap-5">
              {missedDeadlineOrders.length > 0 ? (
                <section className="grid gap-2">
                  <h3 className="m-0 text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-400">
                    Missed deadlines
                  </h3>
                  <ul className="m-0 grid list-none gap-2 p-0">
                    {missedDeadlineOrders.map((order) => (
                      <li key={order.id} className="rounded-xl border border-red-100 bg-red-50/60 p-3.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="m-0 text-[12.5px] font-semibold text-slate-700">
                              {order.order_number} · {order.customer_name}
                            </p>
                            <time className="mt-1 block text-[10.5px] text-slate-400">
                              Deadline missed: {formatDate(order.due_date)}
                            </time>
                          </div>
                          <Link
                            href={`/dashboard/orders/${order.id}`}
                            onClick={() => setNotificationOpen(false)}
                            className="shrink-0 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-red-600 transition hover:bg-red-100"
                          >
                            View order
                          </Link>
                        </div>
                      </li>
                    ))}
                  </ul>
                </section>
              ) : null}
              {notifications.length > 0 ? (
                <section className="grid gap-2">
                  <h3 className="m-0 text-[10.5px] font-bold uppercase tracking-[0.08em] text-slate-400">
                    Activity
                  </h3>
                  <ul className="m-0 grid list-none gap-2 p-0">
                    {notifications.map((notification) => {
                      const target = notificationHref(notification);
                      return (
                        <li key={notification.id} className="rounded-xl border border-slate-200 bg-white p-3.5">
                          <div className="flex items-start justify-between gap-3">
                            <div className="min-w-0">
                              <p className="m-0 text-[12.5px] leading-relaxed text-slate-700">
                                {notification.message}
                              </p>
                              <time className="mt-1.5 block text-[10.5px] text-slate-400">
                                {formatDateTime(notification.created_at)}
                              </time>
                            </div>
                            {target ? (
                              <Link
                                href={target.href}
                                onClick={() => setNotificationOpen(false)}
                                className="shrink-0 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 transition hover:bg-slate-100"
                              >
                                {target.label}
                              </Link>
                            ) : null}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ) : null}
            </div>
          )}
        </Modal>
        {galleryOpen ? (
          <MediaLibraryModal
            open={galleryOpen}
            onClose={() => setGalleryOpen(false)}
            value={[]}
            onSelect={() => setGalleryOpen(false)}
            accept="*/*"
            multiple
            maxSelect={10}
          />
        ) : null}
        <div className="dashboard-content">{children}</div>
      </main>
    </div>
  );
}
