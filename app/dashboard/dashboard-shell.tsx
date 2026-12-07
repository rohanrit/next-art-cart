"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, LogOut, Plus, Users, Building2, Package, FileText, Bell } from "lucide-react";
import { formatDate } from "@/lib/format";
import { logout } from "@/actions/auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { DashboardNavigation } from "@/components/dashboard-navigation";
import { MediaLibraryModal } from "@/components/media-library-modal";

type Order = {
  id: string;
  order_number: string;
  customer_name: string;
  due_date: string;
  workflow_stage: string;
  workflow_substep: string | null;
};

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
    const fetchUnreadCount = async () => {
      const { count, error } = await supabase
        .from("admin_notifications")
        .select("*", { count: "exact", head: true })
        .is("read_at", null);
      if (error) {
        console.error("Failed to fetch notifications:", error.message);
        return;
      }
      setUnreadCount(count ?? 0);
    };
    void fetchUnreadCount();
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
            <span className="notification-badge">{unreadCount}</span>
          </button>
          {notificationOpen ? (
            <div className="notification-modal" role="dialog">
              <div className="modal-header">
                <h2>Notifications</h2>
                <button onClick={() => setNotificationOpen(false)}>×</button>
              </div>
              <div className="modal-body">
                {missedDeadlineOrders.length > 0 ? (
                  <div className="section">
                    <h3>Missed Deadlines</h3>
                    {missedDeadlineOrders.map((order) => (
                      <div key={order.id} className="order-item">
                        <span className="order-number">{order.order_number}</span>
                        <span className="order-customer">{order.customer_name}</span>
                        <span className="order-date">
                          Deadline missed: {formatDate(order.due_date)}
                        </span>
                        <a
                          href={`/dashboard/orders/${order.id}`}
                          className="btn-view"
                          target="_blank"
                        >
                          View Order
                        </a>
                      </div>
                    ))}
                  </div>
                ) : null}
                {unreadCount > 0 && unreadCount > missedDeadlineOrders.length ? (
                  <div className="section">
                    <h3>Other Notifications</h3>
                    <p>You have {unreadCount - missedDeadlineOrders.length} unread notifications</p>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}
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
