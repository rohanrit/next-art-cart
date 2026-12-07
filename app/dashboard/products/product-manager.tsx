"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProduct, saveProduct, type ProductActionResult } from "./actions";
import { ArrowRight, Plus } from "lucide-react";
import { Modal } from "@/components/modal";

type ProductRow = {
  id: string;
  product_code: string;
  name: string;
  description: string;
  category: string;
  product_type: "physical" | "digital";
  unit_price: number | string;
  pricing_details: string;
  image_url: string | null;
  source_url: string | null;
  sort_order: number;
  is_active: boolean;
};

export function ProductManager({ products, totalCount }: { products: ProductRow[]; totalCount: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<ProductRow | null>(null);
  const [formOpen, setFormOpen] = useState(false);
  const [error, setError] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<ProductRow | null>(null);
  const [deleteError, setDeleteError] = useState("");

  function submit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result: ProductActionResult = await saveProduct(formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      setEditing(null);
      setFormOpen(false);
      router.refresh();
    });
  }

  function confirmDelete() {
    if (!deleteTarget) return;
    setDeleteError("");
    startTransition(async () => {
      const result = await deleteProduct(deleteTarget.id);
      if (result.error) {
        setDeleteError(result.error);
        return;
      }
      setDeleteTarget(null);
      router.refresh();
    });
  }

  return (
    <>
      <div className="mb-6 flex items-start justify-between gap-5 max-[680px]:flex-col max-[680px]:items-stretch">
        <div>
          <div className="flex items-start gap-2">
            <div className="w-12 h-12 rounded-full bg-brand flex items-center justify-center shrink-0">
              <ArrowRight size={24} strokeWidth={2.2} aria-hidden="true" className="text-gray-100" />
            </div>
            <div>
              <h2 className="font-heading text-2xl font-semibold text-primary-700">Product catalogue ({totalCount})</h2>
              <p className="text-sm text-gray-700">Manage the catalogue used in quotations.</p>
            </div>
          </div>
        </div>
        <Link
          className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60"
          href="/dashboard/products/new"
        >
          <Plus size={16} strokeWidth={2.2} aria-hidden="true" className="text-gray-100" /> New product
        </Link>
      </div>
      {formOpen ? (
        <form className="mb-[14px] rounded-[13px] border border-dashboard-border bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,.06)]" action={submit}>
          <input type="hidden" name="id" value={editing?.id ?? ""} />
          <div className="grid grid-cols-2 gap-x-[14px] gap-y-0 max-[680px]:grid-cols-1">
            <div className="mb-4 grid gap-[7px]">
              <label htmlFor="productCode">Product code *</label>
              <input
                className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
                id="productCode"
                name="productCode"
                defaultValue={editing?.product_code ?? ""}
                required
              />
            </div>
            <div className="mb-4 grid gap-[7px]">
              <label htmlFor="name">Name *</label>
              <input
                className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
                id="name"
                name="name"
                defaultValue={editing?.name ?? ""}
                required
              />
            </div>
            <div className="col-span-full mb-4 grid gap-[7px] max-[680px]:col-auto">
              <label htmlFor="description">Description</label>
              <textarea
                className="min-h-[95px] w-full resize-y rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
                id="description"
                name="description"
                defaultValue={editing?.description ?? ""}
              />
            </div>
            <div className="mb-4 grid gap-[7px]">
              <label htmlFor="category">Category *</label>
              <input
                className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
                id="category"
                name="category"
                defaultValue={editing?.category ?? ""}
                required
              />
            </div>
            <div className="mb-4 grid gap-[7px]">
              <label htmlFor="productType">Product type</label>
              <select
                className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
                id="productType"
                name="productType"
                defaultValue={editing?.product_type ?? "physical"}
              >
                <option value="physical">Physical</option>
                <option value="digital">Digital</option>
              </select>
            </div>
            <div className="mb-4 grid gap-[7px]">
              <label htmlFor="unitPrice">Unit price *</label>
              <input
                className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
                id="unitPrice"
                name="unitPrice"
                type="number"
                min="0"
                step="0.01"
                defaultValue={editing?.unit_price ?? ""}
                required
              />
            </div>
            <div className="mb-4 grid gap-[7px]">
              <label htmlFor="sortOrder">Sort order</label>
              <input
                className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
                id="sortOrder"
                name="sortOrder"
                type="number"
                min="0"
                defaultValue={editing?.sort_order ?? 0}
              />
            </div>
            <div className="col-span-full mb-4 grid gap-[7px] max-[680px]:col-auto">
              <label htmlFor="pricingDetails">Pricing details</label>
              <textarea
                className="min-h-[95px] w-full resize-y rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
                id="pricingDetails"
                name="pricingDetails"
                defaultValue={editing?.pricing_details ?? ""}
              />
            </div>
            <div className="mb-4 grid gap-[7px]">
              <label htmlFor="imageUrl">Image URL</label>
              <input
                className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
                id="imageUrl"
                name="imageUrl"
                defaultValue={editing?.image_url ?? ""}
              />
            </div>
            <div className="mb-4 grid gap-[7px]">
              <label htmlFor="sourceUrl">Source URL</label>
              <input
                className="min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]"
                id="sourceUrl"
                name="sourceUrl"
                defaultValue={editing?.source_url ?? ""}
              />
            </div>
            <label className="col-span-full flex min-h-10 items-center gap-[9px] rounded-[9px] border border-line px-[10px] py-2 text-[12px] text-[#475467] max-[680px]:col-auto">
              <input type="checkbox" name="isActive" defaultChecked={editing?.is_active ?? true} /> Active catalogue product
            </label>
          </div>
          {error ? (
            <p className="my-[14px] rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">
              {error}
            </p>
          ) : null}
          <div className="flex gap-[10px] max-[680px]:flex-col max-[680px]:items-stretch">
            <button
              className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60"
              type="submit"
              disabled={pending}
            >
              {pending && !deleteTarget ? "Saving..." : "Save product"}
            </button>
            <button
              className="inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]"
              type="button"
              onClick={() => setFormOpen(false)}
            >
              Cancel
            </button>
          </div>
        </form>
      ) : null}
      <section className="overflow-hidden rounded-[13px] border border-dashboard-border bg-white shadow-[0_8px_24px_rgba(15,23,42,.06)]">
        {products.length ? (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left [&_th]:bg-[#e9eef5] [&_th]:px-[14px] [&_th]:py-[11px] [&_th]:text-[10.5px] [&_th]:font-extrabold [&_th]:uppercase [&_th]:tracking-[0.06em] [&_th]:text-[#344054] [&_td]:whitespace-nowrap [&_td]:border-t [&_td]:border-[#d5dee9] [&_td]:px-[14px] [&_td]:py-[13px] [&_td]:text-[12.5px] [&_td]:text-[#344054] [&_td:first-child]:font-semibold [&_td:first-child]:text-[#172033] [&_tbody_tr:hover_td]:bg-[#f1f5f9]">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Type</th>
                  <th>Price</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {products.map((product) => (
                  <tr key={product.id}>
                    <td>
                      {product.name}
                      <br />
                      <span className="text-[#475467]">{product.product_code}</span>
                    </td>
                    <td>{product.category}</td>
                    <td>{product.product_type}</td>
                    <td>₹{Number(product.unit_price).toLocaleString("en-IN")}</td>
                    <td>
                      <span
                        className={`inline-flex items-center rounded-full border px-[9px] py-[5px] text-[10.5px] font-extrabold capitalize ${product.is_active ? "border-[#75e0a7] bg-[#d1fadf] text-[#05603a]" : "border-[#fec84b] bg-[#fef0c7] text-[#93370d]"}`}
                      >
                        {product.is_active ? "Active" : "Inactive"}
                      </span>
                    </td>
                    <td className="whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <button
                          className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 px-3 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100"
                          type="button"
                          onClick={() => {
                            setEditing(product);
                            setFormOpen(true);
                          }}
                        >
                          Edit
                        </button>
                        <button
                          className="inline-flex min-h-8 items-center justify-center rounded-lg border border-red-200 bg-red-50 px-3 text-[11.5px] font-semibold text-red-700 transition hover:bg-red-100"
                          type="button"
                          onClick={() => {
                            setDeleteError("");
                            setDeleteTarget(product);
                          }}
                        >
                          Delete
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="px-4 py-[30px] text-center text-[12px] leading-[1.6] text-[#475467]">No products are in the catalogue.</div>
        )}
      </section>

      <Modal
        open={!!deleteTarget}
        onClose={() => {
          if (pending) return;
          setDeleteTarget(null);
          setDeleteError("");
        }}
        title="Delete product"
        description={deleteTarget ? `Delete “${deleteTarget.name}” (${deleteTarget.product_code})? This action cannot be undone.` : undefined}
        size="sm"
        ariaLabel="Confirm product deletion"
        footer={
          <>
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-[10px] border border-line bg-white px-4 text-[13px] font-bold text-[#344054] transition hover:bg-[#f8f8fc] disabled:cursor-wait disabled:opacity-60"
              type="button"
              disabled={pending}
              onClick={() => {
                setDeleteTarget(null);
                setDeleteError("");
              }}
            >
              Cancel
            </button>
            <button
              className="inline-flex min-h-10 items-center justify-center rounded-[10px] border border-transparent bg-[#d92d20] px-4 text-[13px] font-bold text-white transition hover:bg-[#b42318] disabled:cursor-wait disabled:opacity-60"
              type="button"
              disabled={pending}
              onClick={confirmDelete}
            >
              {pending ? "Deleting..." : "Delete product"}
            </button>
          </>
        }
      >
        <p className="m-0 text-[13px] leading-[1.6] text-slate-600">
          The product will be removed from the catalogue.
        </p>
        {deleteError ? (
          <p className="mt-3 rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">
            {deleteError}
          </p>
        ) : null}
      </Modal>
    </>
  );
}
