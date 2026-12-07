import Link from "next/link";
import { formatDate } from "@/lib/format";
import { requireStaff } from "@/lib/auth";

export const instant = false;

type LeadsPageProps = {
  searchParams: Promise<{ filter?: string }>;
};

const FILTERS = [
  { key: null, label: "All", title: "All leads" },
  { key: "hot", label: "Hot", title: "Qualified leads ready to convert" },
  { key: "unattained", label: "Unattained", title: "New leads not yet contacted" },
] as const;

export default async function LeadsPage({ searchParams }: LeadsPageProps) {
  const params = await searchParams;
  const filter =
    params.filter === "hot" || params.filter === "unattained" ? params.filter : null;
  const { supabase } = await requireStaff();
  let query = supabase
    .from("leads")
    .select("id,enquiry_number,name,email,whatsapp_number,country_code,product_interest,status,target_date,created_at,orders(id)");

  if (filter === "hot") query = query.eq("status", "qualified");
  if (filter === "unattained") query = query.eq("status", "new");

  query = query.order(filter === "hot" ? "target_date" : "created_at", {
    ascending: filter === "hot",
  });

  const { data: leads, error } = await query;

  if (error) {
    throw new Error(`Could not load leads: ${error.message}`);
  }

  return (
    <>
      <div className="page-heading">
        <div><h1>Leads</h1><p>Customer leads received through the enquiry form.</p></div>
        <Link className="button button-primary" href="/enquiry">Open public form ↗</Link>
      </div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((item) => {
          const active = filter === item.key;
          const href = item.key ? `/dashboard/leads?filter=${item.key}` : "/dashboard/leads";
          return (
            <Link
              key={item.label}
              href={href}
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
      <section className="panel">
        {leads?.length ? (
          <div className="table-wrap">
            <table className="data-table">
              <thead>
                <tr><th>Lead</th><th>Customer</th><th>WhatsApp</th><th>Interest</th><th>Needed by</th><th>Status</th><th /></tr>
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
          <div className="empty-state">
            {filter
              ? `No ${filter === "hot" ? "hot" : "unattained"} leads found.`
              : "There are no leads yet. Share the enquiry form with customers to get started."}
          </div>
        )}
      </section>
    </>
  );
}
