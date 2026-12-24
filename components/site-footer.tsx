import { Suspense } from "react";
import { io } from "next/cache";
import { getPublicBrandSettings } from "@/lib/branding";

export function SiteFooter() {
  return (
    <Suspense fallback={null}>
      <BrandFooterLinks />
    </Suspense>
  );
}

async function BrandFooterLinks() {
  await io();
  const brand = await getPublicBrandSettings();
  const links = [
    { label: "Facebook", href: brand.facebookUrl },
    { label: "Instagram", href: brand.instagramUrl },
  ].filter((link) => link.href);
  if (!links.length) return null;

  return (
    <footer className="mx-auto flex w-full max-w-290 flex-wrap items-center justify-center gap-3 px-7 pb-8 pt-6 text-xs text-slate-600">
      <span className="font-semibold">Follow {brand.businessName}</span>
      {links.map((link) => (
        <a
          key={link.label}
          className="inline-flex min-h-8 items-center justify-center rounded-full border border-line bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-75"
          href={link.href}
          target="_blank"
          rel="noopener noreferrer"
        >
          {link.label}
        </a>
      ))}
    </footer>
  );
}
