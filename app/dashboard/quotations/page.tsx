import Link from "next/link";
import { redirect } from "next/navigation";
import { DashboardPagination } from "@/components/dashboard-pagination";
import { DASHBOARD_PAGE_SIZE, pageCount, pageRange, parsePageParam } from "@/lib/pagination";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/lib/auth";

export const instant = false;

type QuotationsPageProps = {
  searchParams: Promise<{ page?: string }>;
};

function quotationsHref(page?: number) {
  return page && page > 1 ? `/dashboard/quotations?page=${page}` : "/dashboard/quotations";
}

export default async function QuotationsPage({ searchParams }: QuotationsPageProps) {
  const params = await searchParams;
  const requestedPage = parsePageParam(params.page);
  const { from, to } = pageRange(requestedPage);
  const { supabase } = await requireStaff();
  const { data: quotations, error, count } = await supabase
    .from("quotations")
    .select("id,quotation_number,lead_id,status,due_date,created_at", { count: "exact" })
    .order("created_at", { ascending: false })
    .range(from, to);

  if (error) {
    throw new Error(`Could not load quotations: ${error.message}`);
  }

  const totalCount = count ?? 0;
  const totalPages = pageCount(totalCount);
  if (requestedPage > totalPages && totalCount > 0) {
    redirect(quotationsHref(totalPages));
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
      <div className="page-heading">
        <div><h1>Quotations</h1><p>Prepare, share, and track customer approvals.</p></div>
        <Link className="button button-primary" href="/dashboard/leads">Choose an enquiry</Link>
      </div>
      <section className="panel">
        {quotations?.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead><tr><th>Quotation</th><th>Customer</th><th>Created</th><th>Delivery date</th><th>Status</th></tr></thead>
              <tbody>
                {quotations.map((quote) => {
                  const customer = customerById.get(quote.lead_id);
                  return (
                    <tr key={quote.id}>
                      <td><Link className="table-link" href={`/dashboard/quotations/${quote.id}`}>{quote.quotation_number}</Link></td>
                      <td>{customer?.name ?? "Customer"}<br /><span className="muted">{customer?.email}</span></td>
                      <td>{formatDate(quote.created_at)}</td>
                      <td>{formatDate(quote.due_date)}</td>
                      <td><span className={`status-pill status-${quote.status}`}>{quote.status}</span></td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">No quotations yet. Start by choosing an enquiry.</div>
        )}
      </section>
      <DashboardPagination
        basePath="/dashboard/quotations"
        page={requestedPage}
        totalPages={totalPages}
        totalCount={totalCount}
        pageSize={DASHBOARD_PAGE_SIZE}
      />
    </>
  );
}
