// Customers list. Supports simple text search (?q=) and a filter tab.
// Filter tabs: all, flagged (noShowCount > 0), new (no completed bookings).

import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { db } from "@/lib/db";
import { money } from "@/lib/metrics";

type Filter = "all" | "flagged" | "new";

interface Params {
  searchParams: { q?: string; filter?: string };
}

export default async function CustomersPage({ searchParams }: Params) {
  const q = (searchParams.q ?? "").trim();
  const filter: Filter =
    searchParams.filter === "flagged"
      ? "flagged"
      : searchParams.filter === "new"
        ? "new"
        : "all";

  // We build the where clause conditionally so the query stays a single trip.
  const where: Prisma.UserWhereInput = {
    role: "CUSTOMER",
    ...(q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { email: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
    ...(filter === "flagged" ? { noShowCount: { gt: 0 } } : {}),
    ...(filter === "new" ? { bookings: { none: { status: "COMPLETED" } } } : {}),
  };

  const customers = await db.user.findMany({
    where,
    orderBy: { createdAt: "desc" },
    take: 100,
    select: {
      id: true,
      name: true,
      email: true,
      phone: true,
      noShowCount: true,
      createdAt: true,
      _count: { select: { bookings: true } },
      bookings: {
        select: { service: { select: { price: true } }, status: true },
      },
    },
  });

  const totalSpend = (rows: typeof customers[number]["bookings"]) =>
    rows
      .filter((b) => b.status === "COMPLETED" || b.status === "CONFIRMED")
      .reduce((s, b) => s + Number(b.service.price), 0);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Customers</h1>
          <p className="text-sm text-brand-800">
            {customers.length} shown (max 100). Click a row for full details.
          </p>
        </div>
        <form className="flex items-center gap-2">
          <input
            name="q"
            defaultValue={q}
            placeholder="Search name or email…"
            className="rounded-md border border-brand-200 bg-white px-3 py-2 text-sm focus:border-brand-500 focus:outline-none"
          />
          <input type="hidden" name="filter" value={filter} />
          <button
            type="submit"
            className="rounded-md bg-brand-600 px-3 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Search
          </button>
        </form>
      </header>

      <nav className="flex flex-wrap gap-2 border-b border-brand-200 pb-2 text-sm">
        <FilterTab active={filter === "all"} href={qs(q, "all")} label="All" />
        <FilterTab
          active={filter === "flagged"}
          href={qs(q, "flagged")}
          label="Flagged (deposit required)"
        />
        <FilterTab
          active={filter === "new"}
          href={qs(q, "new")}
          label="New — no completed booking yet"
        />
      </nav>

      <div className="overflow-x-auto rounded-2xl bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-brand-100 text-left text-xs uppercase tracking-wide text-brand-700">
            <tr>
              <th className="px-4 py-2">Name</th>
              <th className="px-4 py-2">Email</th>
              <th className="px-4 py-2">Phone</th>
              <th className="px-4 py-2">Bookings</th>
              <th className="px-4 py-2">Total spend</th>
              <th className="px-4 py-2">No-shows</th>
              <th className="px-4 py-2">Since</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {customers.map((c) => (
              <tr key={c.id} className="border-t border-brand-100">
                <td className="px-4 py-2 font-medium">{c.name}</td>
                <td className="px-4 py-2 text-brand-700">{c.email}</td>
                <td className="px-4 py-2 text-brand-700">{c.phone ?? "—"}</td>
                <td className="px-4 py-2">{c._count.bookings}</td>
                <td className="px-4 py-2">{money(totalSpend(c.bookings))}</td>
                <td className="px-4 py-2">
                  {c.noShowCount > 0 ? (
                    <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                      {c.noShowCount}
                    </span>
                  ) : (
                    <span className="text-brand-700">0</span>
                  )}
                </td>
                <td className="px-4 py-2 text-xs text-brand-700">
                  {c.createdAt.toLocaleDateString("en-NG")}
                </td>
                <td className="px-4 py-2">
                  <Link
                    href={`/admin/customers/${c.id}`}
                    className="text-brand-700 underline"
                  >
                    View
                  </Link>
                </td>
              </tr>
            ))}
            {customers.length === 0 && (
              <tr>
                <td
                  colSpan={8}
                  className="px-4 py-6 text-center text-sm text-brand-700"
                >
                  No customers match.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function qs(q: string, filter: Filter): string {
  const p = new URLSearchParams();
  if (q) p.set("q", q);
  if (filter !== "all") p.set("filter", filter);
  const s = p.toString();
  return s ? `/admin/customers?${s}` : "/admin/customers";
}

function FilterTab({
  active,
  href,
  label,
}: {
  active: boolean;
  href: string;
  label: string;
}) {
  return (
    <Link
      href={href}
      className={`rounded-full px-3 py-1.5 transition ${
        active
          ? "bg-brand-600 text-white shadow"
          : "bg-white text-brand-800 hover:bg-brand-100"
      }`}
    >
      {label}
    </Link>
  );
}
