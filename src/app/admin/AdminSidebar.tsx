"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const NAV = [
  { href: "/admin", label: "Overview", icon: "◐" },
  { href: "/admin/bookings", label: "Bookings", icon: "◇" },
  { href: "/admin/customers", label: "Customers", icon: "◔" },
  { href: "/admin/stylists", label: "Staff", icon: "✂" },
  { href: "/admin/services", label: "Services", icon: "♦" },
  { href: "/admin/income", label: "Income", icon: "₦" },
  { href: "/admin/analytics", label: "Analytics", icon: "▲" },
];

export function AdminSidebar() {
  const pathname = usePathname();

  return (
    <aside className="border-r border-brand-200 bg-white px-4 py-6">
      <div className="mb-6 flex items-center gap-2 px-2">
        <span className="flex h-8 w-8 items-center justify-center rounded-md bg-brand-600 text-sm font-bold text-white">
          H
        </span>
        <span className="font-semibold">Admin console</span>
      </div>
      <nav className="space-y-1">
        {NAV.map((item) => {
          const active =
            item.href === "/admin"
              ? pathname === "/admin"
              : pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                active
                  ? "bg-brand-600 text-white shadow"
                  : "text-brand-800 hover:bg-brand-100"
              }`}
            >
              <span className="w-4 text-center">{item.icon}</span>
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <Link
        href="/"
        className="mt-8 flex items-center gap-2 rounded-lg px-3 py-2 text-xs text-brand-700 hover:text-brand-900"
      >
        ← Back to site
      </Link>
    </aside>
  );
}
