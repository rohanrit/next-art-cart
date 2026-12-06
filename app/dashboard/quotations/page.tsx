import Link from "next/link";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/lib/auth";

export const instant = false;

export default async function QuotationsPage() {
  const { supabase } = await requireStaff();
  const { data: quotations, error } = await supabase
    .from("quotations")
    .select("id,quotation_number,lead_id,status,due_date,created_at")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Could not load quotations: ${error.message}`);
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
    </>
  );
}
