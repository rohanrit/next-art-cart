import { Suspense } from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardLoader } from "@/components/dashboard-loader";
import { DashboardPagination } from "@/components/dashboard-pagination";
import { DASHBOARD_PAGE_SIZE, pageCount, pageRange, parsePageParam } from "@/lib/pagination";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/lib/auth";
import { ArrowRight } from "lucide-react";
import { DateFilter } from "@/components/dashboard-date-filter";

export const instant = false;

type QuotationsSearchParams = { q?: string; page?: string; date_from?: string; date_to?: string };

type QuotationsPageProps = {
  searchParams: Promise<QuotationsSearchParams>;
};

function quotationsHref(q?: string, page?: number, dateFrom?: string, dateTo?: string) {
  const params = new URLSearchParams();
  if (q) params.set("q", q);
  if (dateFrom) params.set("date_from", dateFrom);
  if (dateTo) params.set("date_to", dateTo);
  if (page && page > 1) params.set("page", String(page));
  const qs = params.toString();
  return `/dashboard/quotations${qs ? `?${qs}` : ""}`;
}

export default async function QuotationsPage({ searchParams }: QuotationsPageProps) {
  const params = await searchParams;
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
              <h2 className="text-2xl font-semibold text-dashboard-text">Quotations</h2>
              <p className="text-sm text-gray-700">Prepare, share, and track customer approvals.</p>
            </div>
          </div>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60"
          href="/dashboard/leads"
        >
          Choose an enquiry
        </Link>
      </div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <DateFilter defaultFrom={dateFrom} defaultTo={dateTo} />
        <form className="flex items-center gap-2 max-mobile:w-full" action="/dashboard/quotations" method="get">
          {dateFrom ? <input type="hidden" name="date_from" value={dateFrom} /> : null}
          {dateTo ? <input type="hidden" name="date_to" value={dateTo} /> : null}
          <input
            className="min-h-10.5 min-w-0 flex-1 max-w-65 rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a] max-mobile:max-w-none"
            type="text"
            name="q"
            defaultValue={search}
            placeholder="Search quotation or customer"
            aria-label="Search quotations"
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
              href={quotationsHref(undefined, undefined, dateFrom, dateTo)}
            >
              Clear
            </Link>
          ) : null}
        </form>
      </div>
      <Suspense
        key={`quotations|${search}|${requestedPage}|${dateFrom ?? ""}|${dateTo ?? ""}`}
        fallback={<DashboardLoader label="Updating quotations" />}
      >
        <QuotationsList search={search} requestedPage={requestedPage} dateFrom={dateFrom} dateTo={dateTo} />
      </Suspense>
    </>
  );
}

async function QuotationsList({
  search,
  requestedPage,
  dateFrom,
  dateTo,
}: {
  search: string;
  requestedPage: number;
  dateFrom?: string;
  dateTo?: string;
}) {
  const { from, to } = pageRange(requestedPage);
  const { supabase } = await requireStaff();

  let matchingLeadIds: string[] = [];
  if (search) {
    const { data: matchingLeads, error: matchError } = await supabase
      .from("leads")
      .select("id")
      .or(`name.ilike.%${search}%,email.ilike.%${search}%`);
    if (matchError) {
      throw new Error(`Could not search quotation customers: ${matchError.message}`);
    }
    matchingLeadIds = (matchingLeads ?? []).map((lead) => lead.id);
  }

  let query = supabase
    .from("quotations")
    .select("id,quotation_number,lead_id,status,due_date,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (dateFrom) {
    query = query.gte("created_at", dateFrom);
  }
  if (dateTo) {
    query = query.lte("created_at", dateTo);
  }
  if (search) {
    const orParts = [`quotation_number.ilike.%${search}%`];
    if (matchingLeadIds.length) {
      orParts.push(`lead_id.in.(${matchingLeadIds.join(",")})`);
    }
    query = query.or(orParts.join(","));
  }

  const { data: quotations, error, count } = await query;

  if (error) {
    throw new Error(`Could not load quotations: ${error.message}`);
  }

  const totalCount = count ?? 0;
  const totalPages = pageCount(totalCount);
  if (requestedPage > totalPages && totalCount > 0) {
    redirect(quotationsHref(search, totalPages, dateFrom, dateTo));
  }

  const leadIds = [...new Set((quotations ?? []).map((quote) => quote.lead_id))];
  const { data: leads, error: leadsError } = leadIds.length
    ? await supabase.from("leads").select("id,name,email").in("id", leadIds)
    : { data: [], error: null };

  if (leadsError) {
    throw new Error(`Could not load quotation customers: ${leadsError.message}`);
  }

  const customerById = new Map((leads ?? []).map((lead) => [lead.id, lead]));

  return (
    <>
      <section className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card">
        {quotations?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left [&_th]:bg-slate-225 [&_th]:px-3.5 [&_th]:py-2.75 [&_th]:text-10.5 [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-6 [&_th]:text-slate-700 [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-slate-275 [&_td]:px-3.5 [&_td]:py-3.25 [&_td]:text-12.5 [&_td]:text-slate-700 [&_td:first-child]:font-semibold [&_td:first-child]:text-slate-900 [&_tbody_tr:hover_td]:bg-slate-100">
              <thead>
                <tr>
                  <th>Quotation</th>
                  <th>Customer</th>
                  <th>Created</th>
                  <th>Delivery date</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {quotations.map((quote) => {
                  const customer = customerById.get(quote.lead_id);
                  return (
                    <tr key={quote.id}>
                      <td>
                        <Link className="font-bold text-brand" href={`/dashboard/quotations/${quote.id}`}>
                          {quote.quotation_number}
                        </Link>
                      </td>
                      <td>
                        {customer?.name ?? "Customer"}
                        <br />
                        <span className="text-slate-600">{customer?.email}</span>
                      </td>
                      <td>{formatDate(quote.created_at)}</td>
                      <td>{formatDate(quote.due_date)}</td>
                      <td>
                        <span
                          className={`inline-flex items-center rounded-full border px-2.25 py-1.25 text-10.5 font-extrabold capitalize ${quote.status === "approved" || quote.status === "completed" ? "border-emerald-300 bg-emerald-100 text-emerald-800" : quote.status === "submitted" || quote.status === "new" ? "border-blue-300 bg-blue-100 text-blue-700" : quote.status === "rejected" ? "border-red-200 bg-red-100 text-red-700" : quote.status === "draft" || quote.status === "open" ? "border-amber-300 bg-amber-100 text-orange-700" : "border-transparent bg-slate-125 text-slate-700"}`}
                        >
                          {quote.status}
                        </span>
                      </td>
                      <td>
                        <Link
                          className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-11.5 font-semibold text-slate-700 transition hover:bg-slate-100"
                          href={`/dashboard/quotations/${quote.id}`}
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
            {search || dateFrom || dateTo ? "No quotations match the selected filters." : "No quotations yet. Start by choosing an enquiry."}
          </div>
        )}
      </section>
      <DashboardPagination
        basePath="/dashboard/quotations"
        page={requestedPage}
        totalPages={totalPages}
        totalCount={totalCount}
        pageSize={DASHBOARD_PAGE_SIZE}
        params={{ q: search || undefined, date_from: dateFrom, date_to: dateTo }}
      />
    </>
  );
}