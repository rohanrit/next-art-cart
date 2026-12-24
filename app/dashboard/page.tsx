import Link from "next/link";
import { formatDate, formatDateTime, formatRelativeTime } from "@/lib/format";
import { Activity, ArrowRight, BellOff, Clock3, Info, Mail, ReceiptText, ShoppingBag } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { stageLabel } from "@/lib/order-workflow";

export const instant = false;

const cardClass = "overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs";
const cardHeaderClass =
  "flex items-center justify-between gap-4 border-b border-slate-175 bg-gradient-to-r from-brand-75 to-white px-6 py-4";
const cardHeadingClass = "m-0 flex items-center gap-2.5 text-15 font-semibold tracking-n1 text-slate-950";
const cardLinkClass =
  "inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-brand transition hover:bg-brand-100";
const rowCardClass =
  "flex items-start justify-between gap-3 rounded-xl border border-slate-175 bg-white px-3.5 py-3 transition duration-150 hover:border-brand-350 hover:bg-brand-25 hover:shadow-[0_2px_10px_rgba(15,23,42,.04)]";
const rowActionClass =
  "shrink-0 rounded-lg border border-slate-250 bg-slate-50 px-3 py-1.5 text-11.5 font-semibold text-slate-700 transition hover:border-brand hover:bg-brand-100 hover:text-brand";
const emptyStateClass =
  "m-0 rounded-xl border border-dashed border-slate-250 bg-slate-75 px-4 py-5 text-center text-12.5 text-slate-500";
const eyebrowClass = "m-0 text-11 font-bold uppercase tracking-8 text-slate-500";

function leadStatusClass(status: string): string {
  if (status === "approved" || status === "completed") return "border-emerald-300 bg-emerald-100 text-emerald-800";
  if (status === "submitted" || status === "new") return "border-blue-300 bg-blue-100 text-blue-700";
  if (status === "rejected") return "border-red-200 bg-red-100 text-red-700";
  if (status === "draft" || status === "open") return "border-amber-300 bg-amber-100 text-orange-700";
  return "border-slate-200 bg-slate-125 text-slate-700";
}

type DashboardPageProps = {
  searchParams: Promise<{ notificationError?: string }>;
};

export default async function DashboardPage({ searchParams }: DashboardPageProps) {
  const params = await searchParams;
  const { supabase } = await requireStaff();
  const [leadsCount, quotesCount, ordersCount, latestLeads, deadlineOrders, notifications] = await Promise.all([
    supabase.from("leads").select("*", { count: "exact", head: true }),
    supabase.from("quotations").select("*", { count: "exact", head: true }),
    supabase.from("orders").select("*", { count: "exact", head: true }),
    supabase.from("leads").select("id,enquiry_number,name,email,status,target_date,created_at,orders(id)").neq("status", "new").order("created_at", { ascending: false }).limit(5),
    supabase.from("orders").select("id,order_number,customer_name,due_date,workflow_stage,status").neq("workflow_stage", "completed").order("due_date", { ascending: true }).limit(5),
    supabase.from("admin_notifications").select("id,message,created_at,read_at").order("created_at", { ascending: false }).limit(6),
  ]);

  const results = [leadsCount, quotesCount, ordersCount, latestLeads, deadlineOrders, notifications];
  const failed = results.find((result) => result.error);
  if (failed?.error) {
    console.error("Could not load dashboard data.", failed.error);
    throw new Error(`Could not load dashboard data: ${failed.error.message}`);
  }

  const unreadCount = notifications.data?.filter((notification) => !notification.read_at).length ?? 0;

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-mobile:flex-col max-mobile:items-stretch">
        <div className="flex items-start gap-3">
          <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-brand text-white shadow-brand-md">
            <ArrowRight size={22} strokeWidth={2.2} aria-hidden="true" />
          </div>
          <div>
            <h1 className="m-0 text-2xl font-semibold tracking-n2 text-slate-950">Overview</h1>
            <p className="m-0 mt-0.5 text-13 text-slate-500">Here’s what’s happening across your workflow.</p>
          </div>
        </div>
      </div>
      {params.notificationError && (
        <div className="mb-4.75 flex items-center gap-2.5 rounded-xl border border-amber-500 bg-amber-50 px-4 py-3 text-12.5 leading-normal text-orange-800" role="status">
          <Info size={16} aria-hidden="true" className="shrink-0" />
          You’re signed in, but the dashboard access notification could not be recorded.
        </div>
      )}
      <section className="mb-6 grid grid-cols-3 gap-4 max-mobile:grid-cols-1" aria-label="Workflow totals">
        {[
          { label: "Total leads", value: leadsCount.count ?? 0, icon: Mail, tint: "bg-indigo-50 text-indigo-600", accent: "border-t-indigo-600" },
          { label: "Quotations", value: quotesCount.count ?? 0, icon: ReceiptText, tint: "bg-cyan-100 text-cyan-700", accent: "border-t-cyan-600" },
          { label: "Orders", value: ordersCount.count ?? 0, icon: ShoppingBag, tint: "bg-green-100 text-green-700", accent: "border-t-green-600" },
        ].map(({ label, value, icon: Icon, tint, accent }) => (
          <article
            key={label}
            className={`rounded-2xl border border-slate-200 border-t-3 bg-white p-5 shadow-xs transition duration-150 hover:-translate-y-0.5 hover:shadow-[0_12px_30px_rgba(15,23,42,.08)] ${accent}`}
          >
            <span className="flex items-center justify-between gap-3">
              <span className="text-12.5 font-semibold tracking-wide text-slate-600">{label}</span>
              <span className={`grid h-9 w-9 place-items-center rounded-xl ${tint}`}>
                <Icon size={18} aria-hidden="true" />
              </span>
            </span>
            <strong className="mt-3 block text-3xl font-extrabold tracking-n4 text-slate-950">{value}</strong>
          </article>
        ))}
      </section>
      <div className="grid grid-cols-2 gap-4 max-mobile:grid-cols-1">
        <section className={cardClass}>
          <div className={cardHeaderClass}>
            <h2 className={cardHeadingClass}>
              <Mail size={16} aria-hidden="true" className="text-brand" />
              Leads
            </h2>
            <Link href="/dashboard/leads" className={cardLinkClass}>
              All leads <ArrowRight size={13} strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </div>
          <div className="px-5 py-5">
            <h3 className={eyebrowClass}>Attended leads</h3>
            {latestLeads.data?.length ? (
              <ul className="m-0 mt-3 grid list-none gap-2.5 p-0">
                {latestLeads.data.map((lead) => (
                  <li key={lead.id} className={rowCardClass}>
                    <div className="min-w-0">
                      <p className="m-0 text-13 font-semibold text-slate-900">
                        {lead.enquiry_number} · {lead.name}
                      </p>
                      <p className="m-0 mt-1.5 flex flex-wrap items-center gap-1.5 text-11.5 text-slate-500">
                        Needed by {formatDate(lead.target_date)} ·{" "}
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-10.5 font-extrabold capitalize ${leadStatusClass(lead.status)}`}
                        >
                          {lead.status}
                        </span>
                      </p>
                    </div>
                    {lead.orders && lead.orders.length > 0 ? (
                      <Link className={rowActionClass} href={`/dashboard/orders/${lead.orders[0].id}`}>
                        View order
                      </Link>
                    ) : (
                      <Link className={rowActionClass} href={`/dashboard/quotations/new?lead=${lead.id}`}>
                        Create quote
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            ) : (
              <p className={`mt-3 ${emptyStateClass}`}>No attended leads yet.</p>
            )}
          </div>
        </section>
        <section className={cardClass}>
          <div className={cardHeaderClass}>
            <h2 className={cardHeadingClass}>
              <ShoppingBag size={16} aria-hidden="true" className="text-brand" />
              Orders
            </h2>
            <Link href="/dashboard/orders" className={cardLinkClass}>
              All orders <ArrowRight size={13} strokeWidth={2.2} aria-hidden="true" />
            </Link>
          </div>
          <div className="px-5 py-5">
            <h3 className={eyebrowClass}>Live orders by deadline</h3>
            {deadlineOrders.data?.length ? (
              <ul className="m-0 mt-3 grid list-none gap-2.5 p-0">
                {deadlineOrders.data.map((order) => (
                  <li key={order.id} className={rowCardClass}>
                    <div className="min-w-0">
                      <p className="m-0 text-13 font-semibold text-slate-900">
                        {order.order_number} · {order.customer_name}
                      </p>
                      <p className="m-0 mt-1.5 flex flex-wrap items-center gap-1.5 text-11.5 text-slate-500">
                        <Clock3 size={12} aria-hidden="true" />
                        Due {formatDate(order.due_date)} · {stageLabel(order.workflow_stage)}
                      </p>
                    </div>
                    <Link className={rowActionClass} href={`/dashboard/orders/${order.id}`}>
                      View order
                    </Link>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={`mt-3 ${emptyStateClass}`}>No live orders.</p>
            )}
          </div>
        </section>
      </div>
      <section className={`mt-4 ${cardClass}`}>
        <div className={cardHeaderClass}>
          <h2 className={cardHeadingClass}>
            <Activity size={16} aria-hidden="true" className="text-brand" />
            Admin activity
          </h2>
          {unreadCount > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-250 bg-brand-100 px-2.5 py-1 text-11 font-bold text-brand">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" aria-hidden="true" />
              {unreadCount} new
            </span>
          ) : null}
        </div>
        {notifications.data?.length ? (
          <div className="grid gap-2 px-5 py-5">
            {notifications.data.map((notification) => (
              <article
                key={notification.id}
                className="flex items-start gap-3 rounded-xl border border-slate-175 bg-white px-4 py-3 transition duration-150 hover:border-brand-350 hover:bg-brand-25"
              >
                <span
                  className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${notification.read_at ? "bg-slate-300" : "bg-brand shadow-focus-brand"}`}
                  aria-hidden="true"
                />
                <div className="min-w-0 flex-1 flex flex-row items-start gap-2">
                  <p className={`m-0 text-13 leading-normal ${notification.read_at ? "text-slate-600" : "font-semibold text-slate-900"}`}>
                    {notification.message}
                  </p>
                  <time
                    className="block text-11 text-slate-700 inline-flex items-center rounded-full border px-2.5 py-0.5 border-slate-200 bg-slate-125"
                    dateTime={notification.created_at}
                    title={formatDateTime(notification.created_at)}
                  >
                    {formatRelativeTime(notification.created_at)}
                  </time>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <div className="flex flex-col items-center gap-2 px-5 py-10 text-center">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-125 text-slate-450">
              <BellOff size={18} aria-hidden="true" />
            </span>
            <p className="m-0 text-13 font-semibold text-slate-700">No admin activity to show</p>
            <p className="m-0 text-xs text-slate-500">Recent admin updates and notifications will appear here.</p>
          </div>
        )}
      </section>
      <div className="mt-4.75 flex items-start gap-2.5 rounded-xl border border-amber-500 bg-amber-50 px-4 py-3 text-xs leading-normal text-orange-800">
        <Info size={15} aria-hidden="true" className="mt-0.5 shrink-0" />
        Customer emails are processed automatically every 10 minutes. If delivery is unavailable, check the email-provider environment variables and outbox status.
      </div>
    </>
  );
}
