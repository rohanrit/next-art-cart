import Link from "next/link";
import { CountdownTimer } from "@/components/countdown-timer";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/lib/auth";
import { completionPercent, currentLabel, stageLabel } from "@/lib/order-workflow";

export const instant = false;

const NEAR_DEADLINE_DAYS = 7;

type OrdersPageProps = {
  searchParams: Promise<{ filter?: string; q?: string }>;
};

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function ordersHref(filter?: string | null, q?: string) {
  const params = new URLSearchParams();
  if (filter) params.set("filter", filter);
  if (q) params.set("q", q);
  const qs = params.toString();
  return `/dashboard/orders${qs ? `?${qs}` : ""}`;
}

const FILTERS = [
  { key: null, label: "All", title: "All orders" },
  { key: "hot", label: "Hot", title: "Open orders still in progress" },
  { key: "deadline", label: "Near deadline", title: `Due within ${NEAR_DEADLINE_DAYS} days or already overdue` },
] as const;

export default async function OrdersPage({ searchParams }: OrdersPageProps) {
  const params = await searchParams;
  const filter = params.filter === "hot" || params.filter === "deadline" ? params.filter : null;
  const search = (params.q ?? "").trim().replace(/[%(),]/g, " ").replace(/\s+/g, " ").trim();
  const nearDeadline = isoDate(addDays(new Date(), NEAR_DEADLINE_DAYS));
  const { supabase } = await requireStaff();

  let query = supabase
    .from("orders")
    .select("id,order_number,quotation_id,status,workflow_stage,workflow_substep,due_date,original_due_date,due_date_adjusted,customer_name,customer_email,delivery_city,delivery_country");

  if (filter === "hot") {
    query = query.eq("status", "new");
  } else if (filter === "deadline") {
    query = query.lte("due_date", nearDeadline).neq("workflow_stage", "completed");
  }

  if (search) {
    query = query.or(
      `order_number.ilike.%${search}%,customer_name.ilike.%${search}%,customer_email.ilike.%${search}%`,
    );
  }

  query = query.order(filter === "deadline" ? "due_date" : "created_at", {
    ascending: filter === "deadline",
  });

  const { data: orders, error } = await query;

  if (error) {
    throw new Error(`Could not load orders: ${error.message}`);
  }

  return (
    <>
      <div className="page-heading">
        <div><h1>Orders</h1><p>Orders are created automatically when a customer approves a quotation.</p></div>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((item) => {
            const active = filter === item.key;
            return (
              <Link
                key={item.label}
                href={ordersHref(item.key, search)}
                title={item.title}
                aria-current={active ? "page" : undefined}
                className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition ${
                  active
                    ? "border-indigo-600 bg-indigo-600 text-white"
                    : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>
        <form className="flex flex-wrap items-center gap-2" action="/dashboard/orders" method="get">
          {filter ? <input type="hidden" name="filter" value={filter} /> : null}
          <input
            className="input max-w-[240px]"
            type="search"
            name="q"
            defaultValue={search}
            placeholder="Search order or customer"
            aria-label="Search orders"
          />
          <button className="button button-secondary" type="submit">Search</button>
          {search ? (
            <Link className="button button-quiet" href={ordersHref(filter)}>Clear</Link>
          ) : null}
        </form>
      </div>
      <section className="panel">
        {orders?.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Order</th><th>Customer</th><th>Delivery location</th><th>Current due date</th><th>Workflow</th><th>Time remaining</th><th>Status</th></tr></thead>
              <tbody>
                {orders.map((order) => {
                  const ref = { stage: order.workflow_stage, substep: order.workflow_substep };
                  const percent = completionPercent(ref);
                  return (
                    <tr key={order.id}>
                      <td><Link className="table-link" href={`/dashboard/orders/${order.id}`}>{order.order_number}</Link></td>
                      <td>{order.customer_name}<br /><span className="muted">{order.customer_email}</span></td>
                      <td>{order.delivery_city}, {order.delivery_country}</td>
                      <td>
                        {formatDate(order.due_date)}
                        {order.due_date_adjusted && <><br /><span className="muted">Adjusted to allow 7 working days</span></>}
                      </td>
                      <td>
                        {stageLabel(order.workflow_stage)} · {percent}%
                        <br /><span className="muted">{currentLabel(ref)}</span>
                      </td>
                      <td><CountdownTimer targetDate={order.due_date} /></td>
                      <td><span className={`status-pill status-${order.status}`}>{order.status}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">
            {search || filter
              ? "No orders match the selected filters."
              : "No orders yet. An order appears here after a quotation is approved."}
          </div>
        )}
      </section>
    </>
  );
}
