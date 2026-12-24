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
        className={`mx-2.5 mb-2 mt-7 text-10.5 font-extrabold tracking-13 text-slate-450 transition-opacity duration-200 ${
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
              className={`group flex items-center rounded-xl text-13 font-semibold transition-all duration-200 ${
                collapsed ? "justify-center gap-0 px-0 py-3.25" : "gap-2.75 px-3 py-2.75"
              } ${
                active
                  ? "bg-brand text-white shadow-brand-lg"
                  : "text-slate-250 hover:bg-white/10 hover:text-white"
              }`}
              href={link.href}
              key={link.href}
              title={collapsed ? link.label : undefined}
              aria-label={collapsed ? link.label : undefined}
              aria-current={active ? "page" : undefined}
              onClick={onNavigate}
            >
              <span
                className={`grid place-items-center text-sm transition-transform duration-200 group-hover:scale-105 ${
                  collapsed ? "w-auto" : "w-4.75"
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
