"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { MediaField } from "@/components/media-field";
import { saveProduct, type ProductActionResult } from "./actions";

export type ProductRecord = {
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

const inputClass =
  "min-h-[42px] w-full rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]";

const textareaClass =
  "min-h-[95px] w-full resize-y rounded-[9px] border border-[#cbd5e1] bg-white px-3 py-[10px] text-[13px] text-[#172033] outline-none placeholder:text-[#667085] focus:border-[#9b8bf0] focus:shadow-[0_0_0_3px_#5946d21a]";

const primaryButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-transparent bg-brand px-[17px] text-[14px] font-bold text-white shadow-[0_6px_16px_#5946d233] transition duration-150 hover:bg-[#4836bf] disabled:cursor-wait disabled:opacity-60";

const secondaryButtonClass =
  "inline-flex min-h-11 items-center justify-center gap-[10px] rounded-[10px] border border-line bg-white px-[17px] text-[14px] font-bold text-[#344054] transition duration-150 hover:bg-[#f8f8fc]";

type ProductFormProps = {
  product?: ProductRecord;
  onSaved?: () => void;
  onCancel?: () => void;
  cancelHref?: string;
};

export function ProductForm({ product, onSaved, onCancel, cancelHref }: ProductFormProps) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [imageUrl, setImageUrl] = useState(product?.image_url ?? "");

  function submit(formData: FormData) {
    setError("");
    startTransition(async () => {
      const result: ProductActionResult = await saveProduct(formData);
      if (result.error) {
        setError(result.error);
        return;
      }
      if (onSaved) {
        onSaved();
        router.refresh();
      } else {
        router.push("/dashboard/products");
      }
    });
  }

  return (
    <form className="mb-[14px] rounded-[13px] border border-dashboard-border bg-white p-5 shadow-[0_8px_24px_rgba(15,23,42,.06)]" action={submit}>
      <input type="hidden" name="id" value={product?.id ?? ""} />
      <div className="grid grid-cols-2 gap-x-[14px] gap-y-0 max-[680px]:grid-cols-1">
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="productCode">Product code *</label>
          <input className={inputClass} id="productCode" name="productCode" defaultValue={product?.product_code ?? ""} required />
        </div>
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="name">Name *</label>
          <input className={inputClass} id="name" name="name" defaultValue={product?.name ?? ""} required />
        </div>
        <div className="col-span-full mb-4 grid gap-[7px] max-[680px]:col-auto">
          <label htmlFor="description">Description</label>
          <textarea className={textareaClass} id="description" name="description" defaultValue={product?.description ?? ""} />
        </div>
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="category">Category *</label>
          <input className={inputClass} id="category" name="category" defaultValue={product?.category ?? ""} required />
        </div>
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="productType">Product type</label>
          <select className={inputClass} id="productType" name="productType" defaultValue={product?.product_type ?? "physical"}>
            <option value="physical">Physical</option>
            <option value="digital">Digital</option>
          </select>
        </div>
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="unitPrice">Unit price *</label>
          <input className={inputClass} id="unitPrice" name="unitPrice" type="number" min="0" step="0.01" defaultValue={product?.unit_price ?? ""} required />
        </div>
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="sortOrder">Sort order</label>
          <input className={inputClass} id="sortOrder" name="sortOrder" type="number" min="0" defaultValue={product?.sort_order ?? 0} />
        </div>
        <div className="col-span-full mb-4 grid gap-[7px] max-[680px]:col-auto">
          <label htmlFor="pricingDetails">Pricing details</label>
          <textarea className={textareaClass} id="pricingDetails" name="pricingDetails" defaultValue={product?.pricing_details ?? ""} />
        </div>
        <MediaField
          id="imageUrl"
          label="Product image"
          value={imageUrl}
          onChange={setImageUrl}
          hint="Browse or upload an image from the media library."
        />
        <div className="mb-4 grid gap-[7px]">
          <label htmlFor="sourceUrl">Source URL</label>
          <input className={inputClass} id="sourceUrl" name="sourceUrl" defaultValue={product?.source_url ?? ""} />
        </div>
        <label className="col-span-full flex min-h-10 items-center gap-[9px] rounded-[9px] border border-line px-[10px] py-2 text-[12px] text-[#475467] max-[680px]:col-auto">
          <input type="checkbox" name="isActive" defaultChecked={product?.is_active ?? true} /> Active catalogue product
        </label>
      </div>
      {error ? (
        <p className="my-[14px] rounded-[9px] bg-[#fff1f0] px-[13px] py-[11px] text-[12px] leading-[1.5] text-[#b42318]" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex gap-[10px] max-[680px]:flex-col max-[680px]:items-stretch">
        <button className={primaryButtonClass} type="submit" disabled={pending}>
          {pending ? "Saving..." : product ? "Save product" : "Create product"}
        </button>
        {onCancel ? (
          <button className={secondaryButtonClass} type="button" onClick={onCancel}>
            Cancel
          </button>
        ) : cancelHref ? (
          <Link className={secondaryButtonClass} href={cancelHref}>
            Cancel
          </Link>
        ) : null}
      </div>
    </form>
  );
}
