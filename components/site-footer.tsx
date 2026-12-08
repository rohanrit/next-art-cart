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
    <footer className="mx-auto flex w-full max-w-[1160px] flex-wrap items-center justify-center gap-3 px-7 pb-8 pt-6 text-[12px] text-[#475467]">
      <span className="font-semibold">Follow {brand.businessName}</span>
      {links.map((link) => (
        <a
          key={link.label}
          className="inline-flex min-h-8 items-center justify-center rounded-full border border-line bg-white px-3.5 text-[12px] font-semibold text-[#344054] transition hover:bg-[#f8f8fc]"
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
