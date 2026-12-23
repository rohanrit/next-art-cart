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
        <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch">
          <div><h1>New quotation</h1><p>Choose the enquiry this quotation is for.</p></div>
          <Link className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]" href="/dashboard/quotations">Cancel</Link>
        </div>
        <section className="overflow-hidden rounded-[13px] border border-dashboard-border bg-white shadow-[0_8px_24px_rgba(15,23,42,.06)]">
          {leads?.length ? (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left [&_th]:bg-[#e9eef5] [&_th]:px-[14px] [&_th]:py-[11px] [&_th]:text-[10.5px] [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-[0.06em] [&_th]:text-[#344054] [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-[#d5dee9] [&_td]:px-[14px] [&_td]:py-[13px] [&_td]:text-[12.5px] [&_td]:text-[#344054] [&_td:first-child]:font-semibold [&_td:first-child]:text-[#172033] [&_tbody_tr:hover_td]:bg-[#f1f5f9]">
                <thead><tr><th>Enquiry</th><th>Customer</th><th>Needed by</th><th /></tr></thead>
                <tbody>
                  {leads.map((item) => (
                    <tr key={item.id}>
                      <td>{item.enquiry_number}</td>
                      <td>{item.name}<br /><span className="text-[#475467]">{item.email}</span></td>
                      <td>{formatDate(item.target_date)}</td>
                      <td><Link className="font-bold text-brand" href={`/dashboard/quotations/new?lead=${item.id}`}>Choose enquiry</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="px-4 py-[30px] text-center text-[12px] leading-[1.6] text-[#475467]">There are no enquiries to quote yet. <Link className="font-bold text-brand" href="/enquiry">Open the enquiry form</Link>.</div>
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
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch">
        <div><h1>Create quotation</h1><p>For {leadResult.data.name} · {leadResult.data.enquiry_number}</p></div>
        <Link className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]" href="/dashboard/leads">Cancel</Link>
      </div>
      <NewQuotationForm lead={leadResult.data} products={products} frequentProductIds={frequentProductIds} />
    </>
  );
}
