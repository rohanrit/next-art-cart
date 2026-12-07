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
  { href: "/dashboard/leads", label: "Enquiries", Icon: Mail },
  { href: "/dashboard/quotations", label: "Quotations", Icon: ReceiptText },
  { href: "/dashboard/orders", label: "Orders", Icon: ShoppingBag },
  { href: "/dashboard/products", label: "Products", Icon: Package },
];

export function DashboardNavigation() {
  const pathname = usePathname();

  return (
    <>
      <p className="sidebar-caption">WORKSPACE</p>
      <nav className="nav-list" aria-label="Dashboard">
        {links.map((link) => {
          const active =
            pathname === link.href ||
            (link.href !== "/dashboard" && pathname.startsWith(`${link.href}/`));
          return (
            <Link
              className={`nav-link${active ? " nav-link-active" : ""}`}
              href={link.href}
              key={link.href}
              aria-current={active ? "page" : undefined}
            >
              <span className="nav-symbol" aria-hidden="true"><link.Icon size={18} strokeWidth={2} /></span>
              {link.label}
            </Link>
          );
        })}
      </nav>
    </>
  );
}
