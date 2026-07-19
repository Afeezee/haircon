// Overview / KPI dashboard. Every number here is derived from live DB queries
// via src/lib/metrics.ts.

import Link from "next/link";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/StatusBadge";
import { BarChart, Progress } from "@/components/Chart";
import {
  bookingsPerDay,
  depositConversion,
  depositsCollected,
  money,
  noShowRate,
  revenue,
  startOfMonth,
} from "@/lib/metrics";

export default async function AdminHomePage() {
  const now = new Date();
  const monthStart = startOfMonth(now);

  const [
    services,
    stylists,
    customers,
    upcomingBookings,
    revenueMonth,
    depositsMonth,
    noShow,
    depositConv,
    daily,
    flaggedCustomers,
    recentBookings,
  ] = await Promise.all([
    db.service.count(),
    db.stylistProfile.count(),
    db.user.count({ where: { role: "CUSTOMER" } }),
    db.booking.count({ where: { startTime: { gt: now } } }),
    revenue({ from: monthStart }),
    depositsCollected({ from: monthStart }),
    noShowRate(),
    depositConversion(),
    bookingsPerDay(14),
    db.user.findMany({
      where: { noShowCount: { gt: 0 } },
      orderBy: { noShowCount: "desc" },
      take: 6,
      select: { id: true, name: true, email: true, noShowCount: true },
    }),
    db.booking.findMany({
      orderBy: { createdAt: "desc" },
      take: 8,
      include: {
        customer: { select: { name: true } },
        stylist: { include: { user: { select: { name: true } } } },
        service: { select: { name: true } },
      },
    }),
  ]);

  return (
    <div className="space-y-8">
      <header>
        <h1 className="text-3xl font-bold">Overview</h1>
        <p className="text-sm text-brand-800">
          {now.toLocaleDateString("en-NG", {
            weekday: "long",
            day: "numeric",
            month: "long",
            year: "numeric",
          })}{" "}
          · everything from your Neon database in real time.
        </p>
      </header>

      {/* KPI row */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Kpi
          label="Revenue this month"
          value={money(revenueMonth)}
          hint="Confirmed + completed bookings"
          tone="positive"
        />
        <Kpi
          label="Deposits collected"
          value={money(depositsMonth)}
          hint="Cash-in from Paystack this month"
        />
        <Kpi
          label="Upcoming bookings"
          value={upcomingBookings.toString()}
          hint="Between now and forever"
        />
        <Kpi
          label="No-show rate"
          value={`${Math.round(noShow.rate * 100)}%`}
          hint={`${noShow.noShow} no-shows / ${noShow.completed} completed`}
          tone={
            noShow.rate === 0
              ? "positive"
              : noShow.rate > 0.15
                ? "negative"
                : "neutral"
          }
        />
      </section>

      {/* Chart + secondary metrics */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700">
              Bookings created — last 14 days
            </h2>
            <Link
              href="/admin/analytics"
              className="text-xs text-brand-700 hover:underline"
            >
              Analytics →
            </Link>
          </div>
          <div className="mt-4">
            <BarChart data={daily} height={140} />
          </div>
        </div>

        <div className="space-y-4">
          <MetricPanel
            label="Deposit conversion"
            value={`${Math.round(depositConv.rate * 100)}%`}
            sub={`${depositConv.paid} of ${depositConv.required} required deposits paid`}
            barValue={depositConv.rate * 100}
            barTone="green"
          />
          <div className="grid grid-cols-3 gap-3 rounded-2xl bg-white p-4 text-center shadow-sm">
            <MiniStat n={services} label="Services" href="/admin/services" />
            <MiniStat n={stylists} label="Staff" href="/admin/stylists" />
            <MiniStat n={customers} label="Customers" href="/admin/customers" />
          </div>
        </div>
      </section>

      {/* Activity + flagged */}
      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-sm lg:col-span-2">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Recent bookings</h2>
            <Link
              href="/admin/bookings"
              className="text-sm text-brand-700 hover:underline"
            >
              View all →
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-brand-100">
            {recentBookings.map((b) => (
              <li
                key={b.id}
                className="flex items-center justify-between gap-3 py-3"
              >
                <div className="min-w-0">
                  <div className="truncate font-medium">
                    {b.service.name} · {b.customer.name} → {b.stylist.user.name}
                  </div>
                  <div className="text-xs text-brand-700">
                    {b.startTime.toLocaleString("en-NG")}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {b.requiresDeposit && (
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${
                        b.depositPaid
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {b.depositPaid ? "Paid" : "Pending"}
                    </span>
                  )}
                  <StatusBadge status={b.status} />
                </div>
              </li>
            ))}
            {recentBookings.length === 0 && (
              <li className="py-6 text-center text-sm text-brand-700">
                No bookings yet.
              </li>
            )}
          </ul>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <div className="flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Flagged customers</h2>
            <Link
              href="/admin/customers?filter=flagged"
              className="text-sm text-brand-700 hover:underline"
            >
              All →
            </Link>
          </div>
          <p className="mt-1 text-xs text-brand-700">
            Deposit required on future bookings.
          </p>
          <ul className="mt-3 space-y-2">
            {flaggedCustomers.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/admin/customers/${c.id}`}
                  className="flex items-center justify-between rounded-lg border border-brand-100 p-3 hover:bg-brand-50"
                >
                  <div className="min-w-0">
                    <div className="truncate font-medium">{c.name}</div>
                    <div className="truncate text-xs text-brand-700">
                      {c.email}
                    </div>
                  </div>
                  <span className="rounded-full bg-red-100 px-2 py-0.5 text-xs font-semibold text-red-800">
                    {c.noShowCount} no-show
                    {c.noShowCount === 1 ? "" : "s"}
                  </span>
                </Link>
              </li>
            ))}
            {flaggedCustomers.length === 0 && (
              <li className="rounded-lg bg-brand-50 p-3 text-xs text-brand-700">
                No flagged customers yet.
              </li>
            )}
          </ul>
        </div>
      </section>
    </div>
  );
}

/* ─────────────── Small presentational atoms ─────────────── */

function Kpi({
  label,
  value,
  hint,
  tone,
}: {
  label: string;
  value: string;
  hint: string;
  tone?: "positive" | "negative" | "neutral";
}) {
  const border =
    tone === "positive"
      ? "border-emerald-200"
      : tone === "negative"
        ? "border-red-200"
        : "border-brand-100";
  const dot =
    tone === "positive"
      ? "bg-emerald-500"
      : tone === "negative"
        ? "bg-red-500"
        : "bg-brand-500";
  return (
    <div className={`rounded-2xl border bg-white p-5 shadow-sm ${border}`}>
      <div className="flex items-center gap-2 text-xs uppercase tracking-wide text-brand-700">
        <span className={`h-1.5 w-1.5 rounded-full ${dot}`} />
        {label}
      </div>
      <div className="mt-2 text-3xl font-bold">{value}</div>
      <div className="mt-1 text-xs text-brand-700">{hint}</div>
    </div>
  );
}

function MetricPanel({
  label,
  value,
  sub,
  barValue,
  barTone,
}: {
  label: string;
  value: string;
  sub: string;
  barValue: number;
  barTone: "brand" | "green" | "red" | "amber";
}) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="text-xs uppercase tracking-wide text-brand-700">
        {label}
      </div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      <div className="mt-3">
        <Progress value={barValue} tone={barTone} />
      </div>
      <div className="mt-2 text-xs text-brand-700">{sub}</div>
    </div>
  );
}

function MiniStat({
  n,
  label,
  href,
}: {
  n: number;
  label: string;
  href: string;
}) {
  return (
    <Link href={href} className="rounded-lg py-1 hover:bg-brand-50">
      <div className="text-xl font-bold">{n}</div>
      <div className="text-[10px] uppercase tracking-wide text-brand-700">
        {label}
      </div>
    </Link>
  );
}
