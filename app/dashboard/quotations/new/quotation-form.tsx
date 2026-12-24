"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ChevronDown, Package, Plus } from "lucide-react";
import { DateInput } from "@/components/date-input";
import { formatCurrency, formatDate } from "@/lib/format";
import { createQuotation, updateQuotation } from "./actions";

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

export type QuotationDraftValues = {
  id: string;
  dueDate: string | null;
  promisedDate: string | null;
  customizationBrief: string | null;
  discountAmount: number | string;
  packagingAmount: number | string;
  taxAmount: number | string;
  paymentStatus: string;
  deliveryTerms: string | null;
  notes: string | null;
  items: { productId: string; quantity: number }[];
};

type NewQuotationFormProps = {
  lead: Lead;
  products: Product[];
  frequentProductIds: string[];
  quotation?: QuotationDraftValues;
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

export function NewQuotationForm({ lead, products, frequentProductIds, quotation }: NewQuotationFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [errorMessage, setErrorMessage] = useState("");

  const [selection, setSelection] = useState<Record<string, Selection>>(() => {
    const initial: Record<string, Selection> = {};
    for (const item of quotation?.items ?? []) {
      initial[item.productId] = { checked: true, quantity: String(item.quantity) };
    }
    return initial;
  });
  const [selectedIds, setSelectedIds] = useState<string[]>(() => (quotation?.items ?? []).map((item) => item.productId));
  const [productSearch, setProductSearch] = useState("");
  const [searchOpen, setSearchOpen] = useState(false);
  const [visibleCount, setVisibleCount] = useState(10);
  const [discount, setDiscount] = useState(() => String(Number(quotation?.discountAmount ?? 0)));
  const [packaging, setPackaging] = useState(() => String(Number(quotation?.packagingAmount ?? 0)));
  const [tax, setTax] = useState(() => String(Number(quotation?.taxAmount ?? 0)));
  const [paymentStatus, setPaymentStatus] = useState(quotation?.paymentStatus ?? "pending");
  const productSearchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handlePointerDown(event: MouseEvent) {
      if (!productSearchRef.current?.contains(event.target as Node)) setSearchOpen(false);
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setSearchOpen(false);
    }
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, []);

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

  const rankedProducts = [
    ...frequentProductIds
      .map((id) => products.find((product) => product.id === id))
      .filter((product): product is Product => product !== undefined),
    ...products.filter((product) => !frequentProductIds.includes(product.id)),
  ].filter((product) => !selectedIds.includes(product.id));

  const searching = productSearch.trim().length > 0;
  const matchingProducts = searching ? filteredProducts : rankedProducts;
  const visibleProducts = matchingProducts.slice(0, visibleCount);
  const hasMoreProducts = matchingProducts.length > visibleCount;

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
        const result = quotation
          ? await updateQuotation(quotation.id, formData)
          : await createQuotation(formData);
        if (result.error || !result.quotationId) {
          setErrorMessage(result.error ?? "The quotation could not be saved.");
          return;
        }
        if (!quotation) {
          window.dispatchEvent(new Event("unattended-leads:refresh"));
        }
        router.push(`/dashboard/quotations/${result.quotationId}`);
        router.refresh();
      } catch (error) {
        console.error("Quotation save request failed.", error);
        setErrorMessage("The quotation could not be saved. Please try again.");
      }
    });
  }

  return (
    <form className="rounded-2xl border border-line bg-white p-6 shadow-sm max-mobile:p-4.25" onSubmit={handleSubmit}>
      <input type="hidden" name="leadId" value={lead.id} />

      <section className="rounded-xl border border-dashboard-border bg-white p-4.5 shadow-card" style={{ marginBottom: 8 }}>
        <h2>Customer enquiry</h2>
        <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0"><span>Customer</span><strong>{lead.name}</strong></div>
        <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0"><span>Email</span><strong>{lead.email}</strong></div>
        <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0"><span>Needed by</span><strong>{formatDate(lead.target_date)}</strong></div>
        <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0"><span>Theme</span><strong>{lead.theme}</strong></div>
        <div className="flex justify-between gap-4.5 border-b border-slate-150 py-2.25 text-11.5 text-slate-600 last:border-b-0"><span>Interest</span><strong>{lead.product_interest || "—"}</strong></div>
      </section>

      <h2 className="mb-3.5 mt-2.25 border-b border-line pb-2.5 text-13 font-bold" style={{ marginTop: 24 }}>Quotation details</h2>
      <div className="grid grid-cols-2 gap-x-3.5 gap-y-0 max-mobile:grid-cols-1">
        <DateInput id="dueDate" name="dueDate" label="Deadline *" defaultValue={quotation?.dueDate ?? lead.target_date} required />
        <DateInput id="promisedDate" name="promisedDate" label="Delivery date" defaultValue={quotation?.promisedDate ?? undefined} />
        <div className="col-span-full mb-4 max-mobile:col-auto">
          <label htmlFor="customizationBrief">Customization brief</label>
          <textarea className="min-h-23.75 w-full resize-y rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="customizationBrief" name="customizationBrief" maxLength={4000} defaultValue={quotation?.customizationBrief ?? ""} />
        </div>
      </div>

      <h2 className="mb-3.5 mt-2.25 border-b border-line pb-2.5 text-13 font-bold">Catalogue products</h2>
      {products.length ? (
        <>
          <div className="relative" ref={productSearchRef}>
            <div className="mb-4" style={{ marginBottom: 0 }}>
              <label htmlFor="productSearch">Search and add catalogue product</label>
              <input
                className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]"
                id="productSearch"
                value={productSearch}
                onChange={(event) => {
                  setProductSearch(event.target.value);
                  setVisibleCount(10);
                  setSearchOpen(true);
                }}
                onFocus={() => setSearchOpen(true)}
                placeholder="Search by name, code, or category"
                autoComplete="off"
              />
            </div>
            {searchOpen ? (
              <div
                className="absolute left-0 right-0 top-full z-5 mt-1 max-h-85 overflow-y-auto rounded-9 border border-line bg-white shadow-popover"
                onScroll={(event) => {
                  const target = event.currentTarget;
                  if (hasMoreProducts && target.scrollTop + target.clientHeight >= target.scrollHeight - 48) {
                    setVisibleCount((count) => count + 10);
                  }
                }}
              >
                {visibleProducts.length ? (
                  <>
                    {visibleProducts.map((product) => (
                      <button
                        className="group flex w-full items-center gap-3 border-0 border-b border-slate-175 bg-white px-4 py-3 text-left transition duration-150 last:border-b-0 hover:bg-brand-50"
                        type="button"
                        key={product.id}
                        onClick={() => addProduct(product.id)}
                      >
                        <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-indigo-50 text-brand transition group-hover:bg-brand group-hover:text-white">
                          <Package size={16} aria-hidden="true" />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-13 font-semibold text-slate-900">{product.name}</span>
                          <span className="mt-0.5 flex flex-wrap items-center gap-x-1.5 text-11.5 text-slate-500">
                            <span>{product.product_code}</span>
                            <span aria-hidden="true">·</span>
                            <span>{product.category}</span>
                            <span aria-hidden="true">·</span>
                            <strong className="font-semibold text-slate-700">{formatCurrency(product.unit_price)}</strong>
                          </span>
                        </span>
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-brand-250 bg-brand-100 px-2.5 py-1 text-11 font-bold text-brand transition group-hover:border-brand group-hover:bg-brand group-hover:text-white">
                          <Plus size={12} strokeWidth={2.5} aria-hidden="true" />
                          Add
                        </span>
                      </button>
                    ))}
                    {hasMoreProducts ? (
                      <button
                        className="flex w-full items-center justify-center gap-1.5 border-0 bg-brand-25 px-4 py-3 text-11.5 font-semibold text-brand transition hover:bg-brand-100"
                        type="button"
                        onClick={() => setVisibleCount((count) => count + 10)}
                      >
                        <ChevronDown size={14} aria-hidden="true" />
                        Load more ({matchingProducts.length - visibleCount} remaining)
                      </button>
                    ) : null}
                  </>
                ) : (
                  <p className="m-0 p-3 text-11 text-slate-600">{searching ? "No matching catalogue products." : "All catalogue products have been added."}</p>
                )}
              </div>
            ) : null}
          </div>

          {selectedIds.length ? (
            <div className="mt-2.5 grid gap-2">
              {selectedIds.map((id) => {
                const product = products.find((item) => item.id === id);
                if (!product) return null;
                const entry = selection[id];
                return (
                  <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 rounded-9 border border-line bg-slate-25 px-2.75 py-2.5 max-mobile:grid-cols-1" key={id}>
                    <input type="hidden" name="productIds" value={id} />
                    <div>
                      <strong>{product.name}</strong>
                      <small>{product.product_code} · {formatCurrency(product.unit_price)} each</small>
                    </div>
                    <div className="flex items-center gap-2 max-mobile:w-full">
                      <input
                        className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]"
                        aria-label={`Quantity for ${product.name}`}
                        name={`quantity_${id}`}
                        type="number"
                        min="1"
                        max="10000"
                        value={entry?.quantity ?? "1"}
                        onChange={(event) => updateSelection(id, { quantity: event.target.value })}
                      />
                      <button
                        className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-line bg-white px-4.25 text-sm font-bold text-slate-700 transition duration-150 hover:bg-slate-75"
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
            <div className="text-xs text-slate-500 mt-1">Search for a product above, then add it to this quotation.</div>
          )}
        </>
      ) : (
        <div className="mb-4.75 rounded-10 border border-amber-500 bg-amber-50 px-3.5 py-3 text-xs leading-normal text-orange-800">No active products are in the catalogue. Add products before creating a quotation.</div>
      )}

      <h2 className="mb-3.5 mt-2.25 border-b border-line pb-2.5 text-13 font-bold">Pricing</h2>
      <div className="grid grid-cols-2 gap-x-3.5 gap-y-0 max-mobile:grid-cols-1">
        <div className="mb-4">
          <label htmlFor="subtotalDisplay">Subtotal</label>
          <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="subtotalDisplay" value={formatCurrency(subtotal)} readOnly />
        </div>
        <div className="mb-4">
          <label htmlFor="discountAmount">Discount</label>
          <input
            className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]"
            id="discountAmount"
            name="discountAmount"
            type="number"
            min="0"
            step="0.01"
            value={discount}
            onChange={(event) => setDiscount(event.target.value)}
          />
        </div>
        <div className="mb-4">
          <label htmlFor="packagingAmount">Packaging</label>
          <input
            className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]"
            id="packagingAmount"
            name="packagingAmount"
            type="number"
            min="0"
            step="0.01"
            value={packaging}
            onChange={(event) => setPackaging(event.target.value)}
          />
        </div>
        <div className="mb-4">
          <label htmlFor="taxAmount">Tax</label>
          <input
            className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]"
            id="taxAmount"
            name="taxAmount"
            type="number"
            min="0"
            step="0.01"
            value={tax}
            onChange={(event) => setTax(event.target.value)}
          />
        </div>
        <div className="mb-4">
          <label htmlFor="totalDisplay">Total amount *</label>
          <input className="min-h-10.5 w-full rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="totalDisplay" value={formatCurrency(total)} readOnly />
        </div>
      </div>
      <input type="hidden" name="subtotal" value={subtotal} />
      <input type="hidden" name="totalAmount" value={total} />

      <h2 className="mb-3.5 mt-2.25 border-b border-line pb-2.5 text-13 font-bold">Payment &amp; terms</h2>
      <div className="grid grid-cols-2 gap-x-3.5 gap-y-0 max-mobile:grid-cols-1">
        <div className="mb-4">
          <p className="m-0 mb-1.5 text-xs tracking-wide text-slate-600" id="paymentStatusLabel">Payment status</p>
          <input type="hidden" name="paymentStatus" value={paymentStatus} />
          <div className="inline-flex w-fit rounded-9 border border-slate-300 bg-white p-1" role="group" aria-labelledby="paymentStatusLabel">
            {(["pending", "received"] as const).map((status) => {
              const active = (paymentStatus === "received" ? "received" : "pending") === status;
              return (
                <button
                  key={status}
                  className={`min-h-8 rounded-7 px-4 text-xs font-bold capitalize transition ${
                    active
                      ? status === "received"
                        ? "bg-emerald-50 text-emerald-600 shadow-success-sm"
                        : "bg-slate-125 text-slate-600 shadow-hairline"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setPaymentStatus(status)}
                >
                  {status}
                </button>
              );
            })}
          </div>
        </div>
        <div className="col-span-full mb-4 max-mobile:col-auto">
          <label htmlFor="terms">Terms</label>
          <textarea className="min-h-23.75 w-full resize-y rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="terms" name="terms" defaultValue={quotation?.deliveryTerms || DEFAULT_TERMS} maxLength={4000} />
        </div>
        <div className="col-span-full mb-4 max-mobile:col-auto">
          <label htmlFor="notes">Internal notes</label>
          <textarea className="min-h-23.75 w-full resize-y rounded-9 border border-slate-300 bg-white px-3 py-2.5 text-13 text-slate-900 outline-none placeholder:text-slate-500 focus:border-brand-400 focus:shadow-[0_0_0_3px_#5946d21a]" id="notes" name="notes" maxLength={4000} defaultValue={quotation?.notes ?? ""} />
        </div>
      </div>

      {errorMessage && <p className="my-3.5 rounded-9 bg-red-50 px-3.25 py-2.75 text-xs leading-normal text-red-600" role="alert">{errorMessage}</p>}
      <div className="mt-5 flex items-center justify-between gap-3 max-mobile:flex-col max-mobile:items-stretch text-slate-500">
        <small>Quotation approval creates an order and may adjust the delivery date to allow 7 working days.</small>
        <button className="inline-flex min-h-11 items-center justify-center gap-2.5 rounded-10 border border-transparent bg-brand px-4.25 text-sm font-bold text-white shadow-brand transition duration-150 hover:bg-brand-700 disabled:cursor-wait disabled:opacity-60" type="submit" disabled={pending || !products.length}>
          {pending ? (quotation ? "Saving…" : "Creating…") : quotation ? "Save Quotation Changes" : "Create Draft Quotation"}
        </button>
      </div>
    </form>
  );
}
