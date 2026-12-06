import Link from "next/link";
import { formatDate, formatDateTime } from "@/lib/format";
import { ArrowRight, Mail, ReceiptText, ShoppingBag } from "lucide-react";
import { requireStaff } from "@/lib/auth";

export const instant = false;

type DashboardPageProps = {
  searchParams: Promise<{ notificationError?: string }>;
};

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const { supabase } = await requireStaff();
  const [leadsCount, quotesCount, ordersCount, recentLeads, notifications] = await Promise.all([
    supabase.from("leads").select("*", { count: "exact", head: true }),
    supabase.from("quotations").select("*", { count: "exact", head: true }),
    supabase.from("orders").select("*", { count: "exact", head: true }),
    supabase
      .from("leads")
      .select("id,enquiry_number,name,email,status,target_date,created_at")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("admin_notifications")
      .select("id,message,created_at,read_at")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const results = [leadsCount, quotesCount, ordersCount, recentLeads, notifications];
  const failed = results.find((result) => result.error);
  if (failed?.error) {
    console.error("Could not load dashboard data.", failed.error);
    throw new Error(`Could not load dashboard data: ${failed.error.message}`);
  }

  return (
    <>
      <div className="page-heading">
        <div>
          <h1>Overview</h1>
          <p>Here’s what’s happening across your workflow.</p>
        </div>
        <Link className="button button-primary" href="/dashboard/leads">View enquiries</Link>
      </div>
      {params.notificationError && (
        <div className="notice-banner" role="status">
          You’re signed in, but the dashboard access notification could not be recorded.
        </div>
      )}
      <div className="notice-banner">
        Customer emails are processed automatically every 10 minutes. If delivery is unavailable,
        check the email-provider environment variables and outbox status.
      </div>
      <section className="stats-grid" aria-label="Workflow totals">
        <article className="stat-card">
          <span className="stat-card-heading"><span className="stat-label">Total enquiries</span><span className="stat-icon stat-icon-blue"><Mail size={18} /></span></span>
          <strong className="stat-value">{leadsCount.count ?? 0}</strong>
        </article>
        <article className="stat-card">
          <span className="stat-card-heading"><span className="stat-label">Quotations</span><span className="stat-icon stat-icon-cyan"><ReceiptText size={18} /></span></span>
          <strong className="stat-value">{quotesCount.count ?? 0}</strong>
        </article>
        <article className="stat-card">
          <span className="stat-card-heading"><span className="stat-label">Orders</span><span className="stat-icon stat-icon-green"><ShoppingBag size={18} /></span></span>
          <strong className="stat-value">{ordersCount.count ?? 0}</strong>
        </article>
      </section>
      <div className="dashboard-grid">
        <section className="panel">
          <div className="panel-heading">
            <h2>Recent enquiries</h2>
            <Link href="/dashboard/leads">All enquiries <ArrowRight size={12} strokeWidth={2.2} aria-hidden="true" /></Link>
          </div>
          {recentLeads.data?.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead>
                  <tr><th>Enquiry</th><th>Customer</th><th>Needed by</th><th>Status</th></tr>
                </thead>
                <tbody>
                  {recentLeads.data.map((lead) => (
                    <tr key={lead.id}>
                      <td>{lead.enquiry_number}</td>
                      <td>{lead.name}<br /><span className="muted">{lead.email}</span></td>
                      <td>{formatDate(lead.target_date)}</td>
                      <td><span className={`status-pill status-${lead.status}`}>{lead.status}</span></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">No enquiries yet. New submissions will appear here.</div>
          )}
        </section>
        <section className="panel">
          <div className="panel-heading"><h2>Admin activity</h2></div>
          {notifications.data?.length ? (
            <div className="panel-body notification-list">
              {notifications.data.map((notification) => (
                <article className="notification-item" key={notification.id}>
                  <span className="notification-dot" />
                  <div>
                    <p>{notification.message}</p>
                    <time>{formatDateTime(notification.created_at)}</time>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <div className="empty-state">No admin activity to show.</div>
          )}
        </section>
      </div>
    </>
  );
}
