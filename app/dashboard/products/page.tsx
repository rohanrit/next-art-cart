import { redirect } from "next/navigation";
import { DashboardPagination } from "@/components/dashboard-pagination";
import { DASHBOARD_PAGE_SIZE, pageCount, pageRange, parsePageParam } from "@/lib/pagination";
import { requireStaff } from "@/lib/auth";
import { ProductManager } from "./product-manager";

export const instant = false;

type ProductsPageProps = {
  searchParams: Promise<{ page?: string }>;
};

function productsHref(page?: number) {
  return page && page > 1 ? `/dashboard/products?page=${page}` : "/dashboard/products";
}

export default async function ProductsPage({ searchParams }: ProductsPageProps) {
  const params = await searchParams;
  const requestedPage = parsePageParam(params.page);
  const { from, to } = pageRange(requestedPage);
  const { supabase } = await requireStaff();
  const { data, error, count } = await supabase
    .from("products")
    .select("*", { count: "exact" })
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true })
    .range(from, to);
  if (error) throw new Error(`Could not load products: ${error.message}`);

  const totalCount = count ?? 0;
  const totalPages = pageCount(totalCount);
  if (requestedPage > totalPages && totalCount > 0) {
    redirect(productsHref(totalPages));
  }

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch"><div><h1>Products</h1><p>Manage the catalogue used in quotations.</p></div></div>
      <ProductManager products={data ?? []} totalCount={totalCount} />
      <DashboardPagination
        basePath="/dashboard/products"
        page={requestedPage}
        totalPages={totalPages}
        totalCount={totalCount}
        pageSize={DASHBOARD_PAGE_SIZE}
      />
    </>
  );
}
