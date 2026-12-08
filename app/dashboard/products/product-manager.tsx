"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProduct } from "./actions";
import { ArrowRight, Plus } from "lucide-react";
import { Modal } from "@/components/modal";
import { ProductForm, type ProductRecord } from "./product-form";

export function ProductManager({ products, totalCount }: { products: ProductRecord[]; totalCount: number }) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [editing, setEditing] = useState<ProductRecord | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<ProductRecord | null>(null);
  const [deleteError, setDeleteError] = useState("");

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
      {editing ? (
        <ProductForm product={editing} onCancel={() => setEditing(null)} onSaved={() => setEditing(null)} />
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
                          onClick={() => setEditing(product)}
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
