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
        <div className="mb-6 flex items-start justify-between gap-5 max-mobile:flex-col max-mobile:items-stretch">
          <div><h1>New quotation</h1><p>Choose the enquiry this quotation is for.</p></div>
          <Link className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-line bg-white px-4.25 text-sm font-bold text-slate-700 transition duration-150 hover:bg-slate-75" href="/dashboard/quotations">Cancel</Link>
        </div>
        <section className="overflow-hidden rounded-13 border border-dashboard-border bg-white shadow-card">
          {leads?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left [&_th]:bg-slate-225 [&_th]:px-3.5 [&_th]:py-2.75 [&_th]:text-10.5 [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-6 [&_th]:text-slate-700 [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-slate-275 [&_td]:px-3.5 [&_td]:py-3.25 [&_td]:text-12.5 [&_td]:text-slate-700 [&_td:first-child]:font-semibold [&_td:first-child]:text-slate-900 [&_tbody_tr:hover_td]:bg-slate-100">
                <thead><tr><th>Enquiry</th><th>Customer</th><th>Needed by</th><th /></tr></thead>
                <tbody>
                  {leads.map((item) => (
                    <tr key={item.id}>
                      <td>{item.enquiry_number}</td>
                      <td>{item.name}<br /><span className="text-slate-600">{item.email}</span></td>
                      <td>{formatDate(item.target_date)}</td>
                      <td><Link className="font-bold text-brand" href={`/dashboard/quotations/new?lead=${item.id}`}>Choose enquiry</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-4 py-7.5 text-center text-xs leading-1.6 text-slate-600">There are no enquiries to quote yet. <Link className="font-bold text-brand" href="/enquiry">Open the enquiry form</Link>.</div>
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

  const [leadResult, productResult, usageResult] = await Promise.all([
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
    supabase.from("quotation_items").select("product_id"),
  ]);

  if (leadResult.error) throw new Error(`Could not load enquiry: ${leadResult.error.message}`);
  if (productResult.error) throw new Error(`Could not load products: ${productResult.error.message}`);
  if (usageResult.error) console.error(`Could not load product usage: ${usageResult.error.message}`);
  if (!leadResult.data) notFound();

  const usageCounts = new Map<string, number>();
  for (const item of usageResult.data ?? []) {
    usageCounts.set(item.product_id, (usageCounts.get(item.product_id) ?? 0) + 1);
  }
  const products = productResult.data ?? [];
  const frequentProductIds = [...products]
    .sort((a, b) => (usageCounts.get(b.id) ?? 0) - (usageCounts.get(a.id) ?? 0))
    .slice(0, 10)
    .map((product) => product.id);

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-mobile:flex-col max-mobile:items-stretch">
        <div><h1>Create quotation</h1><p>For {leadResult.data.name} · {leadResult.data.enquiry_number}</p></div>
        <Link className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-line bg-white px-4.25 text-sm font-bold text-slate-700 transition duration-150 hover:bg-slate-75" href="/dashboard/leads">Cancel</Link>
      </div>
      <NewQuotationForm lead={leadResult.data} products={products} frequentProductIds={frequentProductIds} />
    </>
  );
}
