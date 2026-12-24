import { Suspense } from "react";
import { io } from "next/cache";
import Link from "next/link";
import { redirect } from "next/navigation";
import { CountdownTimer } from "@/components/countdown-timer";
import { DashboardLoader } from "@/components/dashboard-loader";
import { DashboardPagination } from "@/components/dashboard-pagination";
import { DASHBOARD_PAGE_SIZE, pageCount, pageRange, parsePageParam } from "@/lib/pagination";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/lib/auth";
import { completionPercent, currentLabel, stageLabel } from "@/lib/order-workflow";
import { ArrowRight } from "lucide-react";
import { DateFilter } from "@/components/dashboard-date-filter";

export const instant = false;

const NEAR_DEADLINE_DAYS = 7;

type OrdersSearchParams = { filter?: string; q?: string; page?: string; date_from?: string; date_to?: string };

type OrdersPageProps = {
  searchParams: Promise<OrdersSearchParams>;
};

function isoDate(date: Date) {
  return date.toISOString().slice(0, 10);
}

function addDays(date: Date, days: number) {
  const next = new Date(date);
  next.setDate(next.getDate() + days);
  return next;
}

function ordersHref(filter?: string | null, q?: string, page?: number, dateFrom?: string, dateTo?: string) {
  const params = new URLSearchParams();
  if (filter) params.set("filter", filter);
  if (q) params.set("q", q);
  if (dateFrom) params.set("date_from", dateFrom);
  if (dateTo) params.set("date_to", dateTo);
  if (page && page > 1) params.set("page", String(page));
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
  const search = (params.q ?? "")
    .trim()
    .replace(/[%(),]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  const requestedPage = parsePageParam(params.page);
  const dateFrom = params.date_from;
  const dateTo = params.date_to;

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-mobile:flex-col max-mobile:items-stretch">
        <div>
          <div className="flex items-start gap-2">
            <div className="w-12 h-12 rounded-full bg-brand flex items-center justify-center shrink-0">
              <ArrowRight size={24} strokeWidth={2.2} aria-hidden="true" className="text-gray-100" />
            </div>
            <div>
              <h2 className="text-2xl font-semibold text-dashboard-text">Orders</h2>
              <p className="text-sm text-gray-700">Orders are created automatically when a customer approves a quotation.</p>
            </div>
          </div>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
          href="/dashboard/quotations"
        >
          Choose an Quotation
        </Link>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {FILTERS.map((item) => {
            const active = filter === item.key;
            return (
              <Link
                key={item.label}
                href={ordersHref(item.key, search, undefined, dateFrom, dateTo)}
                title={item.title}
                aria-current={active ? "page" : undefined}
                className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                  active ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-400 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <DateFilter defaultFrom={dateFrom} defaultTo={dateTo} />
        <form className="flex items-center gap-2 max-mobile:w-full" action="/dashboard/orders" method="get">
          {filter ? <input type="hidden" name="filter" value={filter} /> : null}
          {dateFrom ? <input type="hidden" name="date_from" value={dateFrom} /> : null}
          {dateTo ? <input type="hidden" name="date_to" value={dateTo} /> : null}
          <input
            className="min-h-10.5 min-w-0 flex-1 max-w-65 rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a] max-mobile:max-w-none"
            type="text"
            name="q"
            defaultValue={search}
            placeholder="Search order or customer"
            aria-label="Search orders"
          />
          <button
            className="inline-flex min-h-10.5 shrink-0 items-center justify-center rounded-9 border border-slate-400 bg-white px-4 text-13 font-bold text-slate-700 transition duration-150 hover:bg-slate-75"
            type="submit"
          >
            Search
          </button>
          {search ? (
            <Link
              className="inline-flex min-h-10.5 shrink-0 items-center justify-center rounded-9 border border-line bg-white px-4 text-13 font-bold text-slate-700 transition duration-150 hover:bg-slate-75"
              href={ordersHref(filter, undefined, undefined, dateFrom, dateTo)}
            >
              Clear
            </Link>
          ) : null}
        </form>
      </div>
      <Suspense
        key={`orders|${filter ?? ""}|${search}|${requestedPage}|${dateFrom ?? ""}|${dateTo ?? ""}`}
        fallback={<DashboardLoader label="Updating orders" />}
      >
        <OrdersList filter={filter} search={search} requestedPage={requestedPage} dateFrom={dateFrom} dateTo={dateTo} />
      </Suspense>
    </>
  );
}

async function OrdersList({
  filter,
  search,
  requestedPage,
  dateFrom,
  dateTo,
}: {
  filter: "hot" | "deadline" | null;
  search: string;
  requestedPage: number;
  dateFrom?: string;
  dateTo?: string;
}) {
  const { from, to } = pageRange(requestedPage);
  await io();
  const nearDeadline = isoDate(addDays(new Date(), NEAR_DEADLINE_DAYS));
  const { supabase } = await requireStaff();

  let query = supabase
    .from("orders")
    .select("id,order_number,quotation_id,status,workflow_stage,workflow_substep,due_date,original_due_date,due_date_adjusted,customer_name,customer_email,delivery_city,delivery_country", {
      count: "exact",
    });

  if (filter === "hot") {
    query = query.eq("status", "new");
  } else if (filter === "deadline") {
    query = query.lte("due_date", nearDeadline).neq("workflow_stage", "completed");
  }

  if (search) {
    query = query.or(`order_number.ilike.%${search}%,customer_name.ilike.%${search}%,customer_email.ilike.%${search}%`);
  }

  if (dateFrom) {
    query = query.gte("created_at", dateFrom);
  }
  if (dateTo) {
    query = query.lte("created_at", dateTo);
  }

  query = query
    .order(filter === "deadline" ? "due_date" : "created_at", {
      ascending: filter === "deadline",
    })
    .range(from, to);

  const { data: orders, error, count } = await query;

  if (error) {
    throw new Error(`Could not load orders: ${error.message}`);
  }

  const totalCount = count ?? 0;
  const totalPages = pageCount(totalCount);
  if (requestedPage > totalPages && totalCount > 0) {
    redirect(ordersHref(filter, search, totalPages, dateFrom, dateTo));
  }

  return (
    <>
      <section className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card">
        {orders?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left [&_th]:bg-slate-225 [&_th]:px-3.5 [&_th]:py-2.75 [&_th]:text-10.5 [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-6 [&_th]:text-slate-700 [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-slate-275 [&_td]:px-3.5 [&_td]:py-3.25 [&_td]:text-12.5 [&_td]:text-slate-700 [&_td:first-child]:font-semibold [&_td:first-child]:text-slate-900 [&_tbody_tr:hover_td]:bg-slate-100">
              <thead>
                <tr>
                  <th>Order</th>
                  <th>Customer</th>
                  <th>Current due date</th>
                  <th>Workflow</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const ref = { stage: order.workflow_stage, substep: order.workflow_substep };
                  const percent = completionPercent(ref);
                  return (
                    <tr key={order.id}>
                      <td>
                        <Link className="font-bold text-brand" href={`/dashboard/orders/${order.id}`}>
                          {order.order_number}
                        </Link>
                        <br />
                        <span className="text-slate-600">
                          {order.delivery_city}, {order.delivery_country}
                        </span>
                      </td>
                      <td>
                        {order.customer_name}
                        <br />
                        <span className="text-slate-600">{order.customer_email}</span>
                      </td>
                      <td>
                        {formatDate(order.due_date)}
                        {order.due_date_adjusted && (
                          <>
                            <br />
                            <span className="text-slate-600">Adjusted to allow 7 working days</span>
                          </>
                        )}
                        <br />
                        {order.status !== "completed" ? (
                          <CountdownTimer targetDate={order.due_date} />
                        ) : (
                          <span className="text-slate-600">
                            {order.due_date_adjusted ? formatDate(order.due_date_adjusted) : formatDate(order.due_date)} delivered
                          </span>
                        )}
                      </td>
                      <td>
                        {stageLabel(order.workflow_stage)} · {percent}%
                        <br />
                        <span className="text-slate-600">{currentLabel(ref)}</span>
                      </td>
                      <td>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.25 py-1.25 text-10.5 font-extrabold capitalize ${order.status === "approved" || order.status === "completed" ? "border-emerald-300 bg-emerald-100 text-emerald-800" : order.status === "submitted" || order.status === "new" ? "border-blue-300 bg-blue-100 text-blue-700" : order.status === "rejected" ? "border-red-200 bg-red-100 text-red-700" : order.status === "draft" || order.status === "open" ? "border-amber-300 bg-amber-100 text-orange-700" : "border-transparent bg-slate-125 text-slate-700"}`}
                        >
                          {order.status}
                        </span>
                      </td>
                      <td>
                        <Link
                          className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-2.5 py-1.5 text-11.5 font-semibold text-slate-700 transition hover:bg-slate-100"
                          href={`/dashboard/orders/${order.id}`}
                        >
                          View
                        </Link>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-4 py-7.5 text-center text-xs leading-1.6 text-slate-600">
            {search || filter || dateFrom || dateTo ? "No orders match the selected filters." : "No orders yet. An order appears here after a quotation is approved."}
          </div>
        )}
      </section>
      <DashboardPagination
        basePath="/dashboard/orders"
        page={requestedPage}
        totalPages={totalPages}
        totalCount={totalCount}
        pageSize={DASHBOARD_PAGE_SIZE}
        params={{ filter: filter ?? undefined, q: search || undefined, date_from: dateFrom, date_to: dateTo }}
      />
    </>
  );
}