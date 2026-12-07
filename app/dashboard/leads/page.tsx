import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardPagination } from "@/components/dashboard-pagination";
import { DASHBOARD_PAGE_SIZE, pageCount, pageRange, parsePageParam } from "@/lib/pagination";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/lib/auth";
import { ArrowRight } from "lucide-react";
import { DateFilter } from "@/components/dashboard-date-filter";

export const instant = false;

type LeadsPageProps = {
  searchParams: Promise<{ filter?: string; page?: string; date_from?: string; date_to?: string }>;
};

const FILTERS = [
  { key: null, label: "All", title: "All leads" },
  { key: "hot", label: "Hot", title: "Qualified leads ready to convert" },
  { key: "unattained", label: "Unattained", title: "New leads not yet contacted" },
] as const;

function leadsHref(filter?: string | null, page?: number) {
  const params = new URLSearchParams();
  if (filter) params.set("filter", filter);
  if (page && page > 1) params.set("page", String(page));
  const qs = params.toString();
  return `/dashboard/leads${qs ? `?${qs}` : ""}`;
}

export default async function LeadsPage({ searchParams }: LeadsPageProps) {
  const params = await searchParams;
  const filter = params.filter === "hot" || params.filter === "unattained" ? params.filter : null;
  const requestedPage = parsePageParam(params.page);
  const { from, to } = pageRange(requestedPage);
  const { supabase } = await requireStaff();
  const dateFrom = params.date_from;
  const dateTo = params.date_to;
  let query = supabase.from("leads").select("id,enquiry_number,name,email,whatsapp_number,country_code,product_interest,status,target_date,created_at,orders(id)", { count: "exact" });

  if (filter === "hot") query = query.eq("status", "qualified");
  if (filter === "unattained") query = query.eq("status", "new");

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

  const totalCount = count ?? 0;
  const totalPages = pageCount(totalCount);
  if (requestedPage > totalPages && totalCount > 0) {
    redirect(leadsHref(filter, totalPages));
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

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => {
          const active = filter === item.key;
          const href = leadsHref(item.key);
          return (
            <Link
              key={item.label}
              href={href}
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
        <div className="ml-auto max-[680px]:ml-0">
          <DateFilter defaultFrom={dateFrom} defaultTo={dateTo} />
        </div>
      </div>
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
                        <Link
                          className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
                          href={`/dashboard/quotations/new?lead=${lead.id}`}
                        >
                          Create quote
                        </Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-4 py-[30px] text-center text-[12px] leading-[1.6] text-[#475467]">
            {filter ? `No ${filter === "hot" ? "hot" : "unattained"} leads found.` : "There are no leads yet. Share the enquiry form with customers to get started."}
          </div>
        )}
      </section>
      <DashboardPagination
        basePath="/dashboard/leads"
        page={requestedPage}
        totalPages={totalPages}
        totalCount={totalCount}
        pageSize={DASHBOARD_PAGE_SIZE}
        params={{ filter: filter ?? undefined, date_from: dateFrom, date_to: dateTo }}
      />
    </>
  );
}
