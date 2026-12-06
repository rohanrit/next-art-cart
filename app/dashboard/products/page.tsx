import { requireStaff } from "@/lib/auth";
import { ProductManager } from "./product-manager";

export const instant = false;

export default async function ProductsPage() {
  const { supabase } = await requireStaff();
  const { data, error } = await supabase
    .from("products")
    .select("*")
    .order("sort_order", { ascending: true })
    .order("name", { ascending: true });
  if (error) throw new Error(`Could not load products: ${error.message}`);

  return (
    <>
      <div className="page-heading"><div><h1>Products</h1><p>Manage the catalogue used in quotations.</p></div></div>
      <ProductManager products={data ?? []} />
    </>
  );
}
