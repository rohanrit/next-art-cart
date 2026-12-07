import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardPagination } from "@/components/dashboard-pagination";
import { DASHBOARD_PAGE_SIZE, pageCount, pageRange, parsePageParam } from "@/lib/pagination";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/lib/auth";
import { ArrowRight } from "lucide-react";
import { DateFilter } from "@/components/dashboard-date-filter";

export const instant = false;

type QuotationsPageProps = {
  searchParams: Promise<{ page?: string; date_from?: string; date_to?: string }>;
};

function quotationsHref(page?: number) {
  return page && page > 1 ? `/dashboard/quotations?page=${page}` : "/dashboard/quotations";
}

export default async function QuotationsPage({ searchParams }: QuotationsPageProps) {
  const params = await searchParams;
  const requestedPage = parsePageParam(params.page);
  const { from, to } = pageRange(requestedPage);
  const { supabase } = await requireStaff();
  const dateFrom = params.date_from;
  const dateTo = params.date_to;
  let query = supabase.from("quotations").select("id,quotation_number,lead_id,status,due_date,created_at", { count: "exact" }).order("created_at", { ascending: false }).range(from, to);

  if (dateFrom) {
    query = query.gte("created_at", dateFrom);
  }
  if (dateTo) {
    query = query.lte("created_at", dateTo);
  }

  const { data: quotations, error, count } = await query;

  if (error) {
    throw new Error(`Could not load quotations: ${error.message}`);
  }

  const totalCount = count ?? 0;
  const totalPages = pageCount(totalCount);
  if (requestedPage > totalPages && totalCount > 0) {
    redirect(quotationsHref(totalPages));
  }

  const leadIds = [...new Set((quotations ?? []).map((quote) => quote.lead_id))];
  const { data: leads, error: leadsError } = leadIds.length ? await supabase.from("leads").select("id,name,email").in("id", leadIds) : { data: [], error: null };

  if (leadsError) {
    throw new Error(`Could not load quotation customers: ${leadsError.message}`);
  }

  const customerById = new Map((leads ?? []).map((lead) => [lead.id, lead]));

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch">
        <div>
          <div className="flex items-start gap-2">
            <div className="w-12 h-12 rounded-full bg-brand flex items-center justify-center shrink-0">
              <ArrowRight size={24} strokeWidth={2.2} aria-hidden="true" className="text-gray-100" />
            </div>
            <div>
              <h2 className="font-heading text-2xl font-semibold text-primary-700">Quotations</h2>
              <p className="text-sm text-gray-700">Prepare, share, and track customer approvals.</p>
            </div>
          </div>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60"
          href="/dashboard/leads"
        >
          Choose an enquiry
        </Link>
      </div>
      <div className="mb-4 ml-auto max-[680px]:ml-0">
        <DateFilter defaultFrom={dateFrom} defaultTo={dateTo} />
      </div>
      <section className="overflow-hidden rounded-[13px] border border-dashboard-border bg-white shadow-[0_8px_24px_rgba(15,23,42,.06)]">
        {quotations?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left [&_th]:bg-[#e9eef5] [&_th]:px-[14px] [&_th]:py-[11px] [&_th]:text-[10.5px] [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-[0.06em] [&_th]:text-[#344054] [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-[#d5dee9] [&_td]:px-[14px] [&_td]:py-[13px] [&_td]:text-[12.5px] [&_td]:text-[#344054] [&_td:first-child]:font-semibold [&_td:first-child]:text-[#172033] [&_tbody_tr:hover_td]:bg-[#f1f5f9]">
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
                        <span className="text-[#475467]">{customer?.email}</span>
                      </td>
                      <td>{formatDate(quote.created_at)}</td>
                      <td>{formatDate(quote.due_date)}</td>
                      <td>
                        <span
                          className={`inline-flex items-center rounded-full border px-[9px] py-[5px] text-[10.5px] font-extrabold capitalize ${quote.status === "approved" || quote.status === "completed" ? "border-[#75e0a7] bg-[#d1fadf] text-[#05603a]" : quote.status === "submitted" || quote.status === "new" ? "border-[#93c5fd] bg-[#dbeafe] text-[#1d4ed8]" : quote.status === "rejected" ? "border-[#fda29b] bg-[#fee4e2] text-[#912018]" : quote.status === "draft" || quote.status === "open" ? "border-[#fec84b] bg-[#fef0c7] text-[#93370d]" : "border-transparent bg-[#f2f4f7] text-[#344054]"}`}
                        >
                          {quote.status}
                        </span>
                      </td>
                      <td>
                        <Link
                          className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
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
          <div className="px-4 py-[30px] text-center text-[12px] leading-[1.6] text-[#475467]">No quotations yet. Start by choosing an enquiry.</div>
        )}
      </section>
      <DashboardPagination
        basePath="/dashboard/quotations"
        page={requestedPage}
        totalPages={totalPages}
        totalCount={totalCount}
        pageSize={DASHBOARD_PAGE_SIZE}
        params={{ filter: undefined, date_from: dateFrom, date_to: dateTo }}
      />
    </>
  );
}
