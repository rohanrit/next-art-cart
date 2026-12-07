import Link from "next/link";
import { formatDate, formatDateTime } from "@/lib/format";
import { ArrowRight, Mail, ReceiptText, ShoppingBag } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { stageLabel } from "@/lib/order-workflow";

export const instant = false;

type DashboardPageProps = {
  searchParams: Promise<{ notificationError?: string }>;
};

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const { supabase } = await requireStaff();
  const [
    leadsCount,
    quotesCount,
    ordersCount,
    latestLeads,
    unattendedLeads,
    deadlineOrders,
    notifications,
  ] = await Promise.all([
    supabase.from("leads").select("*", { count: "exact", head: true }),
    supabase.from("quotations").select("*", { count: "exact", head: true }),
    supabase.from("orders").select("*", { count: "exact", head: true }),
    supabase
      .from("leads")
      .select("id,enquiry_number,name,email,status,target_date,created_at,orders(id)")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("leads")
      .select("id,enquiry_number,name,email,status,target_date,created_at,orders(id)")
      .eq("status", "new")
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("orders")
      .select("id,order_number,customer_name,due_date,workflow_stage,status")
      .neq("workflow_stage", "completed")
      .order("due_date", { ascending: true })
      .limit(5),
    supabase
      .from("admin_notifications")
      .select("id,message,created_at,read_at")
      .order("created_at", { ascending: false })
      .limit(6),
  ]);

  const results = [
    leadsCount,
    quotesCount,
    ordersCount,
    latestLeads,
    unattendedLeads,
    deadlineOrders,
    notifications,
  ];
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
        <Link className="button button-primary" href="/dashboard/leads">View leads</Link>
      </div>
      {params.notificationError && (
        <div className="notice-banner" role="status">
          You’re signed in, but the dashboard access notification could not be recorded.
        </div>
      )}
      <section className="stats-grid" aria-label="Workflow totals">
        <article className="stat-card">
          <span className="stat-card-heading"><span className="stat-label">Total leads</span><span className="stat-icon stat-icon-blue"><Mail size={18} /></span></span>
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
            <h2>Leads</h2>
            <Link href="/dashboard/leads">All leads <ArrowRight size={12} strokeWidth={2.2} aria-hidden="true" /></Link>
          </div>
          <div className="panel-body grid gap-5">
            <div className="grid gap-2">
              <h3 className="m-0 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">Latest leads</h3>
              {latestLeads.data?.length ? (
                <ul className="m-0 grid list-none gap-2 p-0">
                  {latestLeads.data.map((lead) => (
                    <li key={lead.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="m-0 text-[13px] font-semibold text-slate-900">{lead.enquiry_number} · {lead.name}</p>
                        <p className="m-0 mt-1 text-[11.5px] text-slate-600">
                          Needed by {formatDate(lead.target_date)} · <span className={`status-pill status-${lead.status}`}>{lead.status}</span>
                        </p>
                      </div>
                      {lead.orders && lead.orders.length > 0 ? (
                        <Link className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100" href={`/dashboard/orders/${lead.orders[0].id}`}>View order</Link>
                      ) : (
                        <Link className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100" href={`/dashboard/quotations/new?lead=${lead.id}`}>Create quote</Link>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="m-0 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-[12px] text-slate-600">No leads yet.</p>
              )}
            </div>
            <div className="grid gap-2">
              <h3 className="m-0 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">Unattended leads</h3>
              {unattendedLeads.data?.length ? (
                <ul className="m-0 grid list-none gap-2 p-0">
                  {unattendedLeads.data.map((lead) => (
                    <li key={lead.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 py-2.5">
                      <div className="min-w-0">
                        <p className="m-0 text-[13px] font-semibold text-slate-900">{lead.enquiry_number} · {lead.name}</p>
                        <p className="m-0 mt-1 text-[11.5px] text-slate-600">
                          Needed by {formatDate(lead.target_date)} · <span className={`status-pill status-${lead.status}`}>{lead.status}</span>
                        </p>
                      </div>
                      {lead.orders && lead.orders.length > 0 ? (
                        <Link className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100" href={`/dashboard/orders/${lead.orders[0].id}`}>View order</Link>
                      ) : (
                        <Link className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100" href={`/dashboard/quotations/new?lead=${lead.id}`}>Create quote</Link>
                      )}
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="m-0 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-[12px] text-slate-600">No unattended leads.</p>
              )}
            </div>
          </div>
        </section>
        <section className="panel">
          <div className="panel-heading">
            <h2>Orders</h2>
            <Link href="/dashboard/orders">All orders <ArrowRight size={12} strokeWidth={2.2} aria-hidden="true" /></Link>
          </div>
          <div className="panel-body grid gap-2">
            <h3 className="m-0 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">Live orders by deadline</h3>
            {deadlineOrders.data?.length ? (
              <ul className="m-0 grid list-none gap-2 p-0">
                {deadlineOrders.data.map((order) => (
                  <li key={order.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="m-0 text-[13px] font-semibold text-slate-900">{order.order_number} · {order.customer_name}</p>
                      <p className="m-0 mt-1 text-[11.5px] text-slate-600">
                        Due {formatDate(order.due_date)} · {stageLabel(order.workflow_stage)}
                      </p>
                    </div>
                    <Link className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100" href={`/dashboard/orders/${order.id}`}>View order</Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-[12px] text-slate-600">No live orders.</p>
            )}
          </div>
        </section>
      </div>
      <section className="panel mt-4">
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
      <div className="notice-banner mt-4">
        Customer emails are processed automatically every 10 minutes. If delivery is unavailable,
        check the email-provider environment variables and outbox status.
      </div>  
    </>
  );
}
