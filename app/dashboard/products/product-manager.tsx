"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { deleteProduct, saveProduct, type ProductActionResult } from "./actions";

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

  function remove(productId: string) {
    if (!window.confirm("Delete this product?")) return;
    startTransition(async () => {
      const result = await deleteProduct(productId);
      if (result.error) setError(result.error);
      else router.refresh();
    });
  }

  return (
    <>
      <div className="template-toolbar">
        <div>
          <h2>Product catalogue</h2>
          <p>{totalCount} products</p>
        </div>
        <button className="button button-primary" type="button" onClick={() => { setEditing(null); setFormOpen(true); }}>+ New product</button>
      </div>
      {formOpen ? (
        <form className="template-form" action={submit}>
          <input type="hidden" name="id" value={editing?.id ?? ""} />
          <div className="form-grid">
            <div className="field"><label htmlFor="productCode">Product code *</label><input className="input" id="productCode" name="productCode" defaultValue={editing?.product_code ?? ""} required /></div>
            <div className="field"><label htmlFor="name">Name *</label><input className="input" id="name" name="name" defaultValue={editing?.name ?? ""} required /></div>
            <div className="field field-wide"><label htmlFor="description">Description</label><textarea className="textarea" id="description" name="description" defaultValue={editing?.description ?? ""} /></div>
            <div className="field"><label htmlFor="category">Category *</label><input className="input" id="category" name="category" defaultValue={editing?.category ?? ""} required /></div>
            <div className="field"><label htmlFor="productType">Product type</label><select className="select" id="productType" name="productType" defaultValue={editing?.product_type ?? "physical"}><option value="physical">Physical</option><option value="digital">Digital</option></select></div>
            <div className="field"><label htmlFor="unitPrice">Unit price *</label><input className="input" id="unitPrice" name="unitPrice" type="number" min="0" step="0.01" defaultValue={editing?.unit_price ?? "0"} required /></div>
            <div className="field"><label htmlFor="sortOrder">Sort order</label><input className="input" id="sortOrder" name="sortOrder" type="number" min="0" defaultValue={editing?.sort_order ?? 0} /></div>
            <div className="field field-wide"><label htmlFor="pricingDetails">Pricing details</label><textarea className="textarea" id="pricingDetails" name="pricingDetails" defaultValue={editing?.pricing_details ?? ""} /></div>
            <div className="field"><label htmlFor="imageUrl">Image URL</label><input className="input" id="imageUrl" name="imageUrl" defaultValue={editing?.image_url ?? ""} /></div>
            <div className="field"><label htmlFor="sourceUrl">Source URL</label><input className="input" id="sourceUrl" name="sourceUrl" defaultValue={editing?.source_url ?? ""} /></div>
            <label className="check-option field-wide"><input type="checkbox" name="isActive" defaultChecked={editing?.is_active ?? true} /> Active catalogue product</label>
          </div>
          {error ? <p className="form-message form-message-error" role="alert">{error}</p> : null}
          <div className="template-form-actions">
            <button className="button button-primary" type="submit" disabled={pending}>{pending ? "Saving…" : "Save product"}</button>
            <button className="button button-quiet" type="button" onClick={() => setFormOpen(false)}>Cancel</button>
          </div>
        </form>
      ) : null}
      <section className="panel template-panel">
        {products.length ? (
          <div className="table-wrap">
            <table className="data-table"><thead><tr><th>Product</th><th>Category</th><th>Type</th><th>Price</th><th>Status</th><th /></tr></thead><tbody>
              {products.map((product) => (
                <tr key={product.id}>
                  <td>{product.name}<br /><span className="muted">{product.product_code}</span></td>
                  <td>{product.category}</td><td>{product.product_type}</td><td>₹{Number(product.unit_price).toLocaleString("en-IN")}</td>
                  <td><span className={`status-pill ${product.is_active ? "status-approved" : "status-draft"}`}>{product.is_active ? "Active" : "Inactive"}</span></td>
                  <td><button className="table-link table-action" type="button" onClick={() => { setEditing(product); setFormOpen(true); }}>Edit</button>{" · "}<button className="table-link table-action" type="button" onClick={() => remove(product.id)}>Delete</button></td>
                </tr>
              ))}
            </tbody></table>
          </div>
        ) : <div className="empty-state">No products are in the catalogue.</div>}
      </section>
    </>
  );
}
