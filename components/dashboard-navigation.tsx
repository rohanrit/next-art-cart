"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Mail,
  Package,
  ReceiptText,
  ShoppingBag,
} from "lucide-react";

const links = [
  { href: "/dashboard", label: "Overview", Icon: LayoutDashboard },
  { href: "/dashboard/leads", label: "Leads", Icon: Mail },
  { href: "/dashboard/quotations", label: "Quotations", Icon: ReceiptText },
  { href: "/dashboard/orders", label: "Orders", Icon: ShoppingBag },
  { href: "/dashboard/products", label: "Products", Icon: Package },
];

export function DashboardNavigation() {
  const pathname = usePathname();

  return (
    <>
      <p className="mx-[10px] mb-[10px] mt-8 text-[10.5px] font-extrabold tracking-[0.13em] text-[#b9c7da] max-[900px]:hidden">WORKSPACE</p>
      <nav className="grid gap-1 max-[900px]:mt-3 max-[900px]:flex max-[900px]:overflow-x-auto" aria-label="Dashboard">
        {links.map((link) => {
          const active =
            pathname === link.href ||
            (link.href !== "/dashboard" && pathname.startsWith(`${link.href}/`));
          return (
            <Link
              className={`flex items-center gap-[11px] rounded-[9px] px-[11px] py-[10px] text-[13px] font-semibold transition max-[900px]:flex-none ${
                active
                  ? "bg-[#4f46e5] text-white shadow-[0_8px_18px_rgba(79,70,229,.28)]"
                  : "text-[#d9e2ee] hover:bg-[#263754] hover:text-white"
              }`}
              href={link.href}
              key={link.href}
              aria-current={active ? "page" : undefined}
            >
              <span className="grid w-[19px] place-items-center text-[14px]" aria-hidden="true"><link.Icon size={18} strokeWidth={2} /></span>
              {link.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
