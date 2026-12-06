"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { DateInput } from "@/components/date-input";
import { formatCurrency, formatDate } from "@/lib/format";
import { createQuotation } from "./actions";

type Lead = {
  id: string;
  enquiry_number: string;
  name: string;
  email: string;
  target_date: string;
  theme: string;
  product_interest: string | null;
};

type Product = {
  id: string;
  product_code: string;
  name: string;
  description: string;
  unit_price: number | string;
  category: string;
};

type NewQuotationFormProps = {
  lead: Lead;
  products: Product[];
};

const DEFAULT_TERMS =
  "Please allow at least 7 working days to complete and deliver your order. If quotation approval is delayed and fewer than 7 working days remain before the delivery date, the delivery date may be adjusted.";

type Selection = { checked: boolean; quantity: string };

function toNumber(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : 0;
}

function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function NewQuotationForm({ lead, products }: NewQuotationFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState("");

  const [selection, setSelection] = useState<Record<string, Selection>>({});
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [productSearch, setProductSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [discount, setDiscount] = useState("0");
  const [packaging, setPackaging] = useState("0");
  const [tax, setTax] = useState("0");
  const [paymentStatus, setPaymentStatus] = useState("pending");

  const subtotal = round2(
    products.reduce((sum, product) => {
      const entry = selection[product.id];
      if (!entry?.checked) return sum;
      const quantity = Math.max(1, Math.floor(toNumber(entry.quantity) || 1));
      return sum + toNumber(String(product.unit_price)) * quantity;
    }, 0)
  );
  const total = round2(Math.max(0, subtotal - toNumber(discount) + toNumber(packaging) + toNumber(tax)));

  function updateSelection(id: string, patch: Partial<Selection>) {
    setSelection((prev) => {
      const current = prev[id] ?? { checked: false, quantity: "1" };
      return { ...prev, [id]: { ...current, ...patch } };
    });
  }

  function addProduct(id: string) {
    updateSelection(id, { checked: true, quantity: selection[id]?.quantity ?? "1" });
    setSelectedIds((current) => current.includes(id) ? current : [...current, id]);
    setProductSearch("");
    setSearchOpen(false);
  }

  function removeProduct(id: string) {
    updateSelection(id, { checked: false });
    setSelectedIds((current) => current.filter((selectedId) => selectedId !== id));
  }

  const filteredProducts = products.filter((product) => {
    const search = productSearch.trim().toLowerCase();
    if (!search) return !selectedIds.includes(product.id);
    return !selectedIds.includes(product.id) && (
      product.name.toLowerCase().includes(search) ||
      product.product_code.toLowerCase().includes(search) ||
      product.category.toLowerCase().includes(search)
    );
  });

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (!Object.values(selection).some((entry) => entry.checked)) {
      setErrorMessage("Select at least one catalogue product.");
      return;
    }

    const formData = new FormData(event.currentTarget);
    startTransition(async () => {
      try {
        const result = await createQuotation(formData);
        if (result.error || !result.quotationId) {
          setErrorMessage(result.error ?? "The quotation could not be created.");
          return;
        }
        router.push(`/dashboard/quotations/${result.quotationId}`);
        router.refresh();
      } catch (error) {
        console.error("Quotation creation request failed.", error);
        setErrorMessage("The quotation could not be created. Please try again.");
      }
    });
  }

  return (
    <form className="form-card" onSubmit={handleSubmit}>
      <input type="hidden" name="leadId" value={lead.id} />

      <section className="detail-card" style={{ marginBottom: 8 }}>
        <h2>Customer enquiry</h2>
        <div className="detail-row"><span>Customer</span><strong>{lead.name}</strong></div>
        <div className="detail-row"><span>Email</span><strong>{lead.email}</strong></div>
        <div className="detail-row"><span>Needed by</span><strong>{formatDate(lead.target_date)}</strong></div>
        <div className="detail-row"><span>Theme</span><strong>{lead.theme}</strong></div>
        <div className="detail-row"><span>Interest</span><strong>{lead.product_interest || "—"}</strong></div>
      </section>

      <h2 className="form-section-title" style={{ marginTop: 24 }}>Quotation details</h2>
      <div className="form-grid">
        <DateInput id="dueDate" name="dueDate" label="Deadline *" defaultValue={lead.target_date} required />
        <DateInput id="promisedDate" name="promisedDate" label="Delivery date" />
        <div className="field field-wide">
          <label htmlFor="customizationBrief">Customization brief</label>
          <textarea className="textarea" id="customizationBrief" name="customizationBrief" maxLength={4000} />
        </div>
      </div>

      <h2 className="form-section-title">Catalogue products</h2>
      {products.length ? (
        <>
          <div className="product-search">
            <div className="field" style={{ marginBottom: 0 }}>
              <label htmlFor="productSearch">Search and add catalogue product</label>
              <input
                className="input"
                id="productSearch"
                value={productSearch}
                onChange={(event) => {
                  setProductSearch(event.target.value);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                placeholder="Search by name, code, or category"
                autoComplete="off"
              />
            </div>
            {searchOpen && productSearch.trim() ? (
              <div className="product-search-results">
                {filteredProducts.length ? filteredProducts.slice(0, 8).map((product) => (
                  <button
                    className="product-search-result"
                    type="button"
                    key={product.id}
                    onClick={() => addProduct(product.id)}
                  >
                    <span>
                      <strong>{product.name}</strong>
                      <small>{product.product_code} · {product.category} · {formatCurrency(product.unit_price)}</small>
                    </span>
                    <span className="add-product-label">Add</span>
                  </button>
                )) : (
                  <p className="muted product-search-empty">No matching catalogue products.</p>
                )}
              </div>
            ) : null}
          </div>

          {selectedIds.length ? (
            <div className="selected-product-list">
              {selectedIds.map((id) => {
                const product = products.find((item) => item.id === id);
                if (!product) return null;
                const entry = selection[id];
                return (
                  <div className="selected-product" key={id}>
                    <input type="hidden" name="productIds" value={id} />
                    <div>
                      <strong>{product.name}</strong>
                      <small>{product.product_code} · {formatCurrency(product.unit_price)} each</small>
                    </div>
                    <div className="selected-product-actions">
                      <input
                        className="input"
                        aria-label={`Quantity for ${product.name}`}
                        name={`quantity_${id}`}
                        type="number"
                        min="1"
                        max="10000"
                        value={entry?.quantity ?? "1"}
                        onChange={(event) => updateSelection(id, { quantity: event.target.value })}
                      />
                      <button
                        className="button button-quiet"
                        type="button"
                        onClick={() => removeProduct(id)}
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="muted product-empty">Search for a product above, then add it to this quotation.</div>
          )}
        </>
      ) : (
        <div className="notice-banner">No active products are in the catalogue. Add products before creating a quotation.</div>
      )}

      <h2 className="form-section-title">Pricing</h2>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="subtotalDisplay">Subtotal</label>
          <input className="input" id="subtotalDisplay" value={formatCurrency(subtotal)} readOnly />
        </div>
        <div className="field">
          <label htmlFor="discountAmount">Discount</label>
          <input
            className="input"
            id="discountAmount"
            name="discountAmount"
            type="number"
            min="0"
            step="0.01"
            value={discount}
            onChange={(event) => setDiscount(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="packagingAmount">Packaging</label>
          <input
            className="input"
            id="packagingAmount"
            name="packagingAmount"
            type="number"
            min="0"
            step="0.01"
            value={packaging}
            onChange={(event) => setPackaging(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="taxAmount">Tax</label>
          <input
            className="input"
            id="taxAmount"
            name="taxAmount"
            type="number"
            min="0"
            step="0.01"
            value={tax}
            onChange={(event) => setTax(event.target.value)}
          />
        </div>
        <div className="field">
          <label htmlFor="totalDisplay">Total amount *</label>
          <input className="input" id="totalDisplay" value={formatCurrency(total)} readOnly />
        </div>
      </div>
      <input type="hidden" name="subtotal" value={subtotal} />
      <input type="hidden" name="totalAmount" value={total} />

      <h2 className="form-section-title">Payment &amp; terms</h2>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="paymentStatus">Payment status</label>
          <select
            className="select"
            id="paymentStatus"
            name="paymentStatus"
            value={paymentStatus}
            onChange={(event) => setPaymentStatus(event.target.value)}
          >
            <option value="pending">Pending</option>
            <option value="received">Received</option>
          </select>
        </div>
        <div className="field field-wide">
          <label htmlFor="terms">Terms</label>
          <textarea className="textarea" id="terms" name="terms" defaultValue={DEFAULT_TERMS} maxLength={4000} />
        </div>
        <div className="field field-wide">
          <label htmlFor="notes">Internal notes</label>
          <textarea className="textarea" id="notes" name="notes" maxLength={4000} />
        </div>
      </div>

      {errorMessage && <p className="form-message form-message-error" role="alert">{errorMessage}</p>}
      <div className="form-footer">
        <small>Quotation approval creates an order and may adjust the delivery date to allow 7 working days.</small>
        <button className="button button-primary" type="submit" disabled={pending || !products.length}>
          {pending ? "Creating…" : "Create draft quotation"}
        </button>
      </div>
    </form>
  );
}
