"use client";

import Image from "next/image";
import { useEffect, useState } from "react";

type PaymentQrProps = {
  initialHasQr: boolean;
};

export function PaymentQr({ initialHasQr }: PaymentQrProps) {
  const [hasQr, setHasQr] = useState(initialHasQr);
  const [version, setVersion] = useState(0);
  const [checking, setChecking] = useState(false);
  const [missing, setMissing] = useState(false);

  // The branding flag can be stale; verify against the QR endpoint itself so
  // a freshly uploaded QR still appears when the flag says none exists.
  useEffect(() => {
    if (initialHasQr) return;
    let active = true;
    void (async () => {
      try {
        const response = await fetch("/api/branding/payment-qr", { cache: "no-store" });
        if (!active || !response.ok) return;
        setVersion((current) => current + 1);
        setHasQr(true);
      } catch {
        // Keep the placeholder; the customer can retry with the reload button.
      }
    })();
    return () => {
      active = false;
    };
  }, [initialHasQr]);

  async function reload() {
    setChecking(true);
    setMissing(false);
    try {
      const response = await fetch("/api/branding/payment-qr", { cache: "no-store" });
      if (response.ok) {
        setVersion((current) => current + 1);
        setHasQr(true);
      } else {
        setHasQr(false);
        setMissing(true);
      }
    } catch {
      setHasQr(false);
      setMissing(true);
    } finally {
      setChecking(false);
    }
  }

  return (
    <div className="grid justify-items-start gap-[10px]">
      <p className="m-0 text-[12px] leading-[1.6] text-[#475467]">
        {missing
          ? "No payment QR code is available right now. Please contact TheArtCart support to get payment details."
          : hasQr
            ? "Scan the QR code below to make your payment. Keep the payment confirmation for your records."
            : "The payment QR code isn’t available right now. Reload it, or contact support if it keeps missing."}
      </p>
      {hasQr ? (
        <Image
          key={version}
          unoptimized
          className="rounded-xl border border-line bg-white p-2"
          src={`/api/branding/payment-qr?v=${version}`}
          alt="Payment QR code"
          width={180}
          height={180}
          onError={() => setHasQr(false)}
        />
      ) : (
        <Image
          unoptimized
          className="rounded-xl border border-line bg-white p-2"
          src="/api/branding/logo"
          alt="TheArtCart"
          width={180}
          height={180}
        />
      )}
      <button
        className="inline-flex min-h-8 items-center justify-center rounded-lg border border-slate-300 bg-white px-3 text-[11.5px] font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-wait disabled:opacity-60"
        type="button"
        onClick={reload}
        disabled={checking}
      >
        {checking ? "Checking…" : "Reload QR"}
      </button>
    </div>
  );
}
