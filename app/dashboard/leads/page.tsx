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

type LeadsSearchParams = { filter?: string; q?: string; page?: string; date_from?: string; date_to?: string };

type LeadQuotation = {
  id: string;
  quotation_number: string;
  status: string;
  payment_status: string;
};

type LeadsPageProps = {
  searchParams: Promise<LeadsSearchParams>;
};

const FILTERS = [
  { key: null, label: "All", title: "All leads" },
  { key: "hot", label: "Hot", title: "Qualified leads ready to convert" },
  { key: "unattained", label: "Unattained", title: "New leads not yet contacted" },
] as const;

function leadsHref(filter?: string | null, q?: string, page?: number, dateFrom?: string, dateTo?: string) {
  const params = new URLSearchParams();
  if (filter) params.set("filter", filter);
  if (q) params.set("q", q);
  if (dateFrom) params.set("date_from", dateFrom);
  if (dateTo) params.set("date_to", dateTo);
  if (page && page > 1) params.set("page", String(page));
  const qs = params.toString();
  return `/dashboard/leads${qs ? `?${qs}` : ""}`;
}

export default async function LeadsPage({ searchParams }: LeadsPageProps) {
  const params = await searchParams;
  const filter = params.filter === "hot" || params.filter === "unattained" ? params.filter : null;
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
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch">
        <div>
          <div className="flex items-start gap-2">
            <div className="w-12 h-12 rounded-full bg-brand flex items-center justify-center shrink-0">
              <ArrowRight size={24} strokeWidth={2.2} aria-hidden="true" className="text-gray-100" />
            </div>
            <div>
              <h2 className="font-heading text-2xl font-semibold text-primary-700">Leads</h2>
              <p className="text-sm text-gray-700">Customer leads received through the enquiry form.</p>
            </div>
          </div>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60"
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
                href={leadsHref(item.key, search, undefined, dateFrom, dateTo)}
                title={item.title}
                aria-current={active ? "page" : undefined}
                className={`rounded-full border px-3 py-1.5 text-[12px] font-semibold transition ${
                  active ? "border-indigo-600 bg-indigo-600 text-white" : "border-slate-400 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {item.label}
              </Link>
            );
          })}
        </div>

        <DateFilter defaultFrom={dateFrom} defaultTo={dateTo} />
        <form className="flex items-center gap-2 max-[680px]:w-full" action="/dashboard/leads" method="get">
          {filter ? <input type="hidden" name="filter" value={filter} /> : null}
          {dateFrom ? <input type="hidden" name="date_from" value={dateFrom} /> : null}
          {dateTo ? <input type="hidden" name="date_to" value={dateTo} /> : null}
          <input
            className="min-h-[42px] min-w-0 flex-1 max-w-[260px] rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a] max-[680px]:max-w-none"
            type="text"
            name="q"
            defaultValue={search}
            placeholder="Search lead or customer"
            aria-label="Search leads"
          />
          <button
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-[9px] border border-[#b8c4d4] bg-white px-4 text-[13px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]"
            type="submit"
          >
            Search
          </button>
          {search ? (
            <Link
              className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-[9px] border border-line bg-white px-4 text-[13px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]"
              href={leadsHref(filter, undefined, undefined, dateFrom, dateTo)}
            >
              Clear
            </Link>
          ) : null}
        </form>
      </div>
      <Suspense
        key={`leads|${filter ?? ""}|${search}|${requestedPage}|${dateFrom ?? ""}|${dateTo ?? ""}`}
        fallback={<DashboardLoader label="Updating leads" />}
      >
        <LeadsList filter={filter} search={search} requestedPage={requestedPage} dateFrom={dateFrom} dateTo={dateTo} />
      </Suspense>
    </>
  );
}

async function LeadsList({
  filter,
  search,
  requestedPage,
  dateFrom,
  dateTo,
}: {
  filter: "hot" | "unattained" | null;
  search: string;
  requestedPage: number;
  dateFrom?: string;
  dateTo?: string;
}) {
  const { from, to } = pageRange(requestedPage);
  const { supabase } = await requireStaff();
  let query = supabase.from("leads").select("id,enquiry_number,name,email,whatsapp_number,country_code,product_interest,status,target_date,created_at,orders(id)", { count: "exact" });

  if (filter === "hot") query = query.eq("status", "qualified");
  if (filter === "unattained") query = query.eq("status", "new");

  if (search) {
    query = query.or(`enquiry_number.ilike.%${search}%,name.ilike.%${search}%,email.ilike.%${search}%`);
  }

  if (dateFrom) {
    query = query.gte("created_at", dateFrom);
  }
  if (dateTo) {
    query = query.lte("created_at", dateTo);
  }

  query = query
    .order(filter === "hot" ? "target_date" : "created_at", {
      ascending: filter === "hot",
    })
    .range(from, to);

  const { data: leads, error, count } = await query;

  if (error) {
    throw new Error(`Could not load leads: ${error.message}`);
  }

  const leadIds = (leads ?? []).map((lead) => lead.id);
  const quotationsByLead = new Map<string, LeadQuotation>();
  if (leadIds.length) {
    const { data: quotations, error: quotationsError } = await supabase
      .from("quotations")
      .select("id,quotation_number,status,payment_status,lead_id,created_at")
      .in("lead_id", leadIds)
      .order("created_at", { ascending: false });
    if (quotationsError) {
      console.error("Could not load quotations for leads.", quotationsError);
    } else {
      for (const quotation of quotations ?? []) {
        if (!quotationsByLead.has(quotation.lead_id)) {
          quotationsByLead.set(quotation.lead_id, {
            id: quotation.id,
            quotation_number: quotation.quotation_number,
            status: quotation.status,
            payment_status: quotation.payment_status,
          });
        }
      }
    }
  }

  const totalCount = count ?? 0;
  const totalPages = pageCount(totalCount);
  if (requestedPage > totalPages && totalCount > 0) {
    redirect(leadsHref(filter, search, totalPages, dateFrom, dateTo));
  }

  return (
    <>
      <section className="overflow-hidden rounded-[13px] border border-dashboard-border bg-white shadow-[0_8px_24px_rgba(15,23,42,.06)]">
        {leads?.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left [&_th]:bg-[#e9eef5] [&_th]:px-[14px] [&_th]:py-[11px] [&_th]:text-[10.5px] [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-[0.06em] [&_th]:text-[#344054] [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-[#d5dee9] [&_td]:px-[14px] [&_td]:py-[13px] [&_td]:text-[12.5px] [&_td]:text-[#344054] [&_td:first-child]:font-semibold [&_td:first-child]:text-[#172033] [&_tbody_tr:hover_td]:bg-[#f1f5f9]">
              <thead>
                <tr>
                  <th>Lead</th>
                  <th>Customer</th>
                  <th>WhatsApp</th>
                  <th>Interest</th>
                  <th>Needed by</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id}>
                    <td>
                      {lead.enquiry_number}
                      <br />
                      <span className="text-[#475467]">{formatDate(lead.created_at)}</span>
                    </td>
                    <td>
                      {lead.name}
                      <br />
                      <span className="text-[#475467]">{lead.email}</span>
                    </td>
                    <td>
                      {lead.country_code} {lead.whatsapp_number}
                    </td>
                    <td>{lead.product_interest || "—"}</td>
                    <td>{formatDate(lead.target_date)}</td>
                    <td>
                      <span
                        className={`inline-flex items-center rounded-full border px-[9px] py-[5px] text-[10.5px] font-extrabold capitalize ${lead.status === "approved" || lead.status === "completed" ? "border-[#75e0a7] bg-[#d1fadf] text-[#05603a]" : lead.status === "submitted" || lead.status === "new" ? "border-[#93c5fd] bg-[#dbeafe] text-[#1d4ed8]" : lead.status === "rejected" ? "border-[#fda29b] bg-[#fee4e2] text-[#912018]" : lead.status === "draft" || lead.status === "open" ? "border-[#fec84b] bg-[#fef0c7] text-[#93370d]" : "border-transparent bg-[#f2f4f7] text-[#344054]"}`}
                      >
                        {lead.status}
                      </span>
                    </td>
                    <td>
                      {lead.orders && lead.orders.length > 0 ? (
                        <Link
                          className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
                          href={`/dashboard/orders/${lead.orders[0].id}`}
                        >
                          View order
                        </Link>
                      ) : (
                        <QuotationCell quotation={quotationsByLead.get(lead.id)} leadId={lead.id} />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-4 py-[30px] text-center text-[12px] leading-[1.6] text-[#475467]">
            {search || filter || dateFrom || dateTo
              ? "No leads match the selected filters."
              : "There are no leads yet. Share the enquiry form with customers to get started."}
          </div>
        )}
      </section>
      <DashboardPagination
        basePath="/dashboard/leads"
        page={requestedPage}
        totalPages={totalPages}
        totalCount={totalCount}
        pageSize={DASHBOARD_PAGE_SIZE}
        params={{ filter: filter ?? undefined, q: search || undefined, date_from: dateFrom, date_to: dateTo }}
      />
    </>
  );
}

function QuotationCell({ quotation, leadId }: { quotation?: LeadQuotation; leadId: string }) {
  if (!quotation) {
    return (
      <Link
        className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
        href={`/dashboard/quotations/new?lead=${leadId}`}
      >
        Create quote
      </Link>
    );
  }

  const editable = quotation.status === "draft" && quotation.payment_status !== "received";

  return (
    <span className="flex items-center gap-2">
      <Link className="font-semibold text-brand" href={`/dashboard/quotations/${quotation.id}`}>
        {quotation.quotation_number}
      </Link>
      <span
        className={`inline-flex items-center rounded-full border px-[9px] py-[3px] text-[10px] font-extrabold capitalize ${quotation.status === "approved" ? "border-[#75e0a7] bg-[#d1fadf] text-[#05603a]" : quotation.status === "submitted" ? "border-[#93c5fd] bg-[#dbeafe] text-[#1d4ed8]" : "border-[#fec84b] bg-[#fef0c7] text-[#93370d]"}`}
      >
        {quotation.status}
      </span>
      {editable ? (
        <Link
          className="inline-flex min-h-8 items-center justify-center rounded-lg border border-line bg-white px-2.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-100"
          href={`/dashboard/quotations/${quotation.id}/edit`}
        >
          Edit
        </Link>
      ) : null}
    </span>
  );
}