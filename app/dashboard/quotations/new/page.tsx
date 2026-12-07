import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { DashboardPagination } from "@/components/dashboard-pagination";
import { DASHBOARD_PAGE_SIZE, pageCount, pageRange, parsePageParam } from "@/lib/pagination";
import { requireStaff } from "@/lib/auth";
import { formatDate } from "@/lib/format";
import { NewQuotationForm } from "./quotation-form";

export const instant = false;

type NewQuotationPageProps = {
  searchParams: Promise<{ lead?: string; page?: string }>;
};

function newQuotationHref(page?: number) {
  return page && page > 1 ? `/dashboard/quotations/new?page=${page}` : "/dashboard/quotations/new";
}

export default async function NewQuotationPage({ searchParams }: NewQuotationPageProps) {
  const { lead: leadId, page: pageParam } = await searchParams;
  const requestedPage = parsePageParam(pageParam);
  const { from, to } = pageRange(requestedPage);
  const { supabase } = await requireStaff();

  if (!leadId) {
    const { data: leads, error, count } = await supabase
      .from("leads")
      .select("id,enquiry_number,name,email,target_date", { count: "exact" })
      .order("created_at", { ascending: false })
      .range(from, to);
    if (error) throw new Error(`Could not load enquiries: ${error.message}`);

    const totalCount = count ?? 0;
    const totalPages = pageCount(totalCount);
    if (requestedPage > totalPages && totalCount > 0) {
      redirect(newQuotationHref(totalPages));
    }

    return (
      <>
        <div className="page-heading">
          <div><h1>New quotation</h1><p>Choose the enquiry this quotation is for.</p></div>
          <Link className="button button-quiet" href="/dashboard/quotations">Cancel</Link>
        </div>
        <section className="panel">
          {leads?.length ? (
            <div className="table-wrap">
              <table className="data-table">
                <thead><tr><th>Enquiry</th><th>Customer</th><th>Needed by</th><th /></tr></thead>
                <tbody>
                  {leads.map((item) => (
                    <tr key={item.id}>
                      <td>{item.enquiry_number}</td>
                      <td>{item.name}<br /><span className="muted">{item.email}</span></td>
                      <td>{formatDate(item.target_date)}</td>
                      <td><Link className="table-link" href={`/dashboard/quotations/new?lead=${item.id}`}>Choose enquiry</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="empty-state">There are no enquiries to quote yet. <Link className="link-brand" href="/enquiry">Open the enquiry form</Link>.</div>
          )}
        </section>
        <DashboardPagination
          basePath="/dashboard/quotations/new"
          page={requestedPage}
          totalPages={totalPages}
          totalCount={totalCount}
          pageSize={DASHBOARD_PAGE_SIZE}
        />
      </>
    );
  }

  const [leadResult, productResult] = await Promise.all([
    supabase
      .from("leads")
      .select("id,enquiry_number,name,email,target_date,theme,product_interest")
      .eq("id", leadId)
      .maybeSingle(),
    supabase
      .from("products")
      .select("id,product_code,name,description,unit_price,category")
      .eq("is_active", true)
      .order("sort_order", { ascending: true })
      .order("name", { ascending: true }),
  ]);

  if (leadResult.error) throw new Error(`Could not load enquiry: ${leadResult.error.message}`);
  if (productResult.error) throw new Error(`Could not load products: ${productResult.error.message}`);
  if (!leadResult.data) notFound();

  return (
    <>
      <div className="page-heading">
        <div><h1>Create quotation</h1><p>For {leadResult.data.name} · {leadResult.data.enquiry_number}</p></div>
        <Link className="button button-quiet" href="/dashboard/leads">Cancel</Link>
      </div>
      <NewQuotationForm lead={leadResult.data} products={productResult.data ?? []} />
    </>
  );
}
