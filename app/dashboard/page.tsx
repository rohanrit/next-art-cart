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
  const [leadsCount, quotesCount, ordersCount, latestLeads, unattendedLeads, deadlineOrders, notifications] = await Promise.all([
    supabase.from("leads").select("*", { count: "exact", head: true }),
    supabase.from("quotations").select("*", { count: "exact", head: true }),
    supabase.from("orders").select("*", { count: "exact", head: true }),
    supabase.from("leads").select("id,enquiry_number,name,email,status,target_date,created_at,orders(id)").order("created_at", { ascending: false }).limit(5),
    supabase.from("leads").select("id,enquiry_number,name,email,status,target_date,created_at,orders(id)").eq("status", "new").order("created_at", { ascending: false }).limit(5),
    supabase.from("orders").select("id,order_number,customer_name,due_date,workflow_stage,status").neq("workflow_stage", "completed").order("due_date", { ascending: true }).limit(5),
    supabase.from("admin_notifications").select("id,message,created_at,read_at").order("created_at", { ascending: false }).limit(6),
  ]);

  const results = [leadsCount, quotesCount, ordersCount, latestLeads, unattendedLeads, deadlineOrders, notifications];
  const failed = results.find((result) => result.error);
  if (failed?.error) {
    console.error("Could not load dashboard data.", failed.error);
    throw new Error(`Could not load dashboard data: ${failed.error.message}`);
  }

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch">
        <div>
          <div className="flex items-start gap-2">
            <div className="w-12 h-12 rounded-full bg-brand flex items-center justify-center shrink-0">
              <ArrowRight size={24} strokeWidth={2.2} aria-hidden="true" className="text-gray-100" />
            </div>
            <div>
              <h2 className="font-heading text-2xl font-semibold text-primary-700">Overview</h2>
              <p className="text-sm text-gray-700">Here’s what’s happening across your workflow.</p>
            </div>
          </div>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60"
          href="/dashboard/leads"
        >
          View leads
        </Link>
      </div>
      {params.notificationError && (
        <div className="mb-[19px] rounded-[10px] border border-[#f5b84b] bg-[#fffaeb] px-[14px] py-3 text-[12px] leading-[1.5] text-[#7c2d12]" role="status">
          You’re signed in, but the dashboard access notification could not be recorded.
        </div>
      )}
      <section className="mb-6 grid grid-cols-3 gap-[14px] max-[680px]:grid-cols-1" aria-label="Workflow totals">
        <article className="rounded-[13px] border border-dashboard-border border-t-[3px] border-t-[#4f46e5] bg-white p-[19px] shadow-[0_8px_24px_rgba(15,23,42,.07)] [&:nth-child(2)]:border-t-[#0891b2] [&:nth-child(3)]:border-t-[#059669]">
          <span className="flex items-center justify-between gap-3">
            <span className="text-[12.5px] font-semibold text-[#475467]">Total leads</span>
            <span className="grid h-[34px] w-[34px] place-items-center rounded-[10px] bg-[#eef2ff] text-[#4f46e5]">
              <Mail size={18} />
            </span>
          </span>
          <strong className="mt-[10px] block text-[29px] font-extrabold tracking-[-0.04em] text-[#0f172a]">{leadsCount.count ?? 0}</strong>
        </article>
        <article className="rounded-[13px] border border-dashboard-border border-t-[3px] border-t-[#4f46e5] bg-white p-[19px] shadow-[0_8px_24px_rgba(15,23,42,.07)] [&:nth-child(2)]:border-t-[#0891b2] [&:nth-child(3)]:border-t-[#059669]">
          <span className="flex items-center justify-between gap-3">
            <span className="text-[12.5px] font-semibold text-[#475467]">Quotations</span>
            <span className="grid h-[34px] w-[34px] place-items-center rounded-[10px] bg-[#cffafe] text-[#0e7490]">
              <ReceiptText size={18} />
            </span>
          </span>
          <strong className="mt-[10px] block text-[29px] font-extrabold tracking-[-0.04em] text-[#0f172a]">{quotesCount.count ?? 0}</strong>
        </article>
        <article className="rounded-[13px] border border-dashboard-border border-t-[3px] border-t-[#4f46e5] bg-white p-[19px] shadow-[0_8px_24px_rgba(15,23,42,.07)] [&:nth-child(2)]:border-t-[#0891b2] [&:nth-child(3)]:border-t-[#059669]">
          <span className="flex items-center justify-between gap-3">
            <span className="text-[12.5px] font-semibold text-[#475467]">Orders</span>
            <span className="grid h-[34px] w-[34px] place-items-center rounded-[10px] bg-[#dcfce7] text-[#15803d]">
              <ShoppingBag size={18} />
            </span>
          </span>
          <strong className="mt-[10px] block text-[29px] font-extrabold tracking-[-0.04em] text-[#0f172a]">{ordersCount.count ?? 0}</strong>
        </article>
      </section>
      <div className="grid grid-cols-2 gap-4 max-[680px]:grid-cols-1">
        <section className="overflow-hidden rounded-[13px] border border-dashboard-border bg-white shadow-[0_8px_24px_rgba(15,23,42,.06)]">
          <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-[#f1f5f9] px-[19px] py-[17px]">
            <h2>Leads</h2>
            <Link href="/dashboard/leads" className="flex items-center gap-2">
              All leads <ArrowRight size={12} strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-5 px-[19px] py-[18px]">
            <div className="grid gap-2">
              <h3 className="m-0 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">Latest leads</h3>
              {latestLeads.data?.length ? (
                <ul className="m-0 grid list-none gap-2 p-0">
                  {latestLeads.data.map((lead) => (
                    <li key={lead.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 py-2.5">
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
                          className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
                          href={`/dashboard/orders/${lead.orders[0].id}`}
                        >
                          View order
                        </Link>
                      ) : (
                        <Link
                          className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
                          href={`/dashboard/quotations/new?lead=${lead.id}`}
                        >
                          Create quote
                        </Link>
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
                          className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
                          href={`/dashboard/orders/${lead.orders[0].id}`}
                        >
                          View order
                        </Link>
                      ) : (
                        <Link
                          className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
                          href={`/dashboard/quotations/new?lead=${lead.id}`}
                        >
                          Create quote
                        </Link>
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
        <section className="overflow-hidden rounded-[13px] border border-dashboard-border bg-white shadow-[0_8px_24px_rgba(15,23,42,.06)]">
          <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-[#f1f5f9] px-[19px] py-[17px]">
            <h2>Orders</h2>
            <Link href="/dashboard/orders" className="flex items-center gap-2">
              All orders <ArrowRight size={12} strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </div>
          <div className="grid gap-2 px-[19px] py-[18px]">
            <h3 className="m-0 text-[11px] font-bold uppercase tracking-[0.08em] text-slate-600">Live orders by deadline</h3>
            {deadlineOrders.data?.length ? (
              <ul className="m-0 grid list-none gap-2 p-0">
                {deadlineOrders.data.map((order) => (
                  <li key={order.id} className="flex items-start justify-between gap-3 rounded-lg border border-slate-300 bg-white px-3 py-2.5">
                    <div className="min-w-0">
                      <p className="m-0 text-[13px] font-semibold text-slate-900">
                        {order.order_number} · {order.customer_name}
                      </p>
                      <p className="m-0 mt-1 text-[11.5px] text-slate-600">
                        Due {formatDate(order.due_date)} · {stageLabel(order.workflow_stage)}
                      </p>
                    </div>
                    <Link
                      className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
                      href={`/dashboard/orders/${order.id}`}
                    >
                      View order
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="m-0 rounded-lg border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-[12px] text-slate-600">No live orders.</p>
            )}
          </div>
        </section>
      </div>
      <section className="panel mt-4 rounded-[13px] border border-dashboard-border bg-white shadow-[0_8px_24px_rgba(15,23,42,.06)]">
        <div className="flex items-center justify-between gap-4 border-b border-dashboard-border bg-[#f1f5f9] px-[19px] py-[17px]">
          <h2>Admin activity</h2>
        </div>
        {notifications.data?.length ? (
          <div className="grid px-[19px] py-[18px]">
            {notifications.data.map((notification) => (
              <article className="grid grid-cols-[8px_1fr] gap-[10px] border-b border-[#edf0f4] py-3 last:border-b-0" key={notification.id}>
                <span className="mt-[5px] h-[7px] w-[7px] rounded-full bg-[#9b8bf0]" />
                <div>
                  <p>{notification.message}</p>
                  <time>{formatDateTime(notification.created_at)}</time>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="px-4 py-[30px] text-center text-[12px] leading-[1.6] text-[#475467]">No admin activity to show.</div>
        )}
      </section>
      <div className="mt-[19px] rounded-[10px] border border-[#f5b84b] bg-[#fffaeb] px-[14px] py-3 text-[12px] leading-[1.5] text-[#7c2d12]">
        Customer emails are processed automatically every 10 minutes. If delivery is unavailable, check the email-provider environment variables and outbox status.
      </div>
    </>
  );
}
