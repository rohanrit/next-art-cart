import Link from "next/link";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/lib/auth";

export const instant = false;

export default async function LeadsPage() {
  const { supabase } = await requireStaff();
  const { data: leads, error } = await supabase
    .from("leads")
    .select("id,enquiry_number,name,email,whatsapp_number,country_code,product_interest,status,target_date,created_at,orders(id)")
    .order("created_at", { ascending: false });

  if (error) {
    throw new Error(`Could not load enquiries: ${error.message}`);
  }

  return (
    <>
      <div className="page-heading">
        <div><h1>Enquiries</h1><p>Customer requests received through the enquiry form.</p></div>
        <Link className="button button-primary" href="/enquiry">Open public form ↗</Link>
      </div>
      <section className="panel">
        {leads?.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Enquiry</th><th>Customer</th><th>WhatsApp</th><th>Interest</th><th>Needed by</th><th>Status</th><th /></tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id}>
                    <td>{lead.enquiry_number}<br /><span className="muted">{formatDate(lead.created_at)}</span></td>
                    <td>{lead.name}<br /><span className="muted">{lead.email}</span></td>
                    <td>{lead.country_code} {lead.whatsapp_number}</td>
                    <td>{lead.product_interest || "—"}</td>
                    <td>{formatDate(lead.target_date)}</td>
                    <td><span className={`status-pill status-${lead.status}`}>{lead.status}</span></td>
                    <td>
                      {lead.orders && lead.orders.length > 0 ? (
                        <span className="muted">Converted to order</span>
                      ) : (
                        <Link className="table-link" href={`/dashboard/quotations/new?lead=${lead.id}`}>Create quote</Link>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="empty-state">There are no enquiries yet. Share the enquiry form with customers to get started.</div>
        )}
      </section>
    </>
  );
}
