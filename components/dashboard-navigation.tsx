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

type DashboardNavigationProps = {
  collapsed?: boolean;
  onNavigate?: () => void;
};

export function DashboardNavigation({ collapsed = false, onNavigate }: DashboardNavigationProps) {
  const pathname = usePathname();

  return (
    <>
      <p
        className={`mx-[10px] mb-2 mt-7 text-[10.5px] font-extrabold tracking-[0.13em] text-[#94a8c4] transition-opacity duration-200 ${
          collapsed ? "pointer-events-none hidden" : ""
        }`}
      >
        WORKSPACE
      </p>
      <nav className="grid gap-1.5" aria-label="Dashboard">
        {links.map((link) => {
          const active =
            pathname === link.href ||
            (link.href !== "/dashboard" && pathname.startsWith(`${link.href}/`));
          return (
            <Link
              className={`group flex items-center rounded-xl text-[13px] font-semibold transition-all duration-200 ${
                collapsed ? "justify-center gap-0 px-0 py-[13px]" : "gap-[11px] px-[12px] py-[11px]"
              } ${
                active
                  ? "bg-brand text-white shadow-[0_8px_20px_#5946d24d]"
                  : "text-[#d9e2ee] hover:bg-white/10 hover:text-white"
              }`}
              href={link.href}
              key={link.href}
              title={collapsed ? link.label : undefined}
              aria-label={collapsed ? link.label : undefined}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
            >
              <span
                className={`grid place-items-center text-[14px] transition-transform duration-200 group-hover:scale-105 ${
                  collapsed ? "w-auto" : "w-[19px]"
                }`}
                aria-hidden="true"
              >
                <link.Icon size={18} strokeWidth={2} />
              </span>
              {!collapsed ? <span className="truncate">{link.label}</span> : null}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
