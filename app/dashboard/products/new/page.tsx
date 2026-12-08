import { Plus } from "lucide-react";
import { requireStaff } from "@/lib/auth";
import { ProductForm } from "../product-form";

export const instant = false;

export default async function NewProductPage() {
  await requireStaff();

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch">
        <div>
          <div className="flex items-start gap-2">
            <div className="w-12 h-12 rounded-full bg-brand flex items-center justify-center shrink-0">
              <Plus size={24} strokeWidth={2.2} aria-hidden="true" className="text-gray-100" />
            </div>
            <div>
              <h2 className="font-heading text-2xl font-semibold text-primary-700">New product</h2>
              <p className="text-sm text-gray-700">Add a product to the catalogue.</p>
            </div>
          </div>
        </div>
      </div>
      <ProductForm cancelHref="/dashboard/products" />
    </>
  );
}
