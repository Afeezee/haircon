// Income breakdown — service revenue and deposits split by service, stylist,
// and time range. Revenue counts CONFIRMED + COMPLETED so we're conservative
// with what the salon has "earned" versus scheduled.

import { db } from "@/lib/db";
import { money, startOfMonth } from "@/lib/metrics";
import { Progress } from "@/components/Chart";

export default async function IncomePage() {
  const now = new Date();
  const monthStart = startOfMonth(now);
  const lastMonthStart = new Date(monthStart);
  lastMonthStart.setMonth(lastMonthStart.getMonth() - 1);

  const [byService, byStylist, monthRows, lastMonthRows, depositsAll, depositsMonth, pendingDeposits] =
    await Promise.all([
      db.booking.findMany({
        where: { status: { in: ["CONFIRMED", "COMPLETED"] } },
        select: {
          service: { select: { id: true, name: true, price: true } },
        },
      }),
      db.booking.findMany({
        where: { status: { in: ["CONFIRMED", "COMPLETED"] } },
        select: {
          stylist: {
            select: {
              id: true,
              user: { select: { name: true } },
            },
          },
          service: { select: { price: true } },
        },
      }),
      db.booking.findMany({
        where: {
          status: { in: ["CONFIRMED", "COMPLETED"] },
          startTime: { gte: monthStart },
        },
        select: { service: { select: { price: true } } },
      }),
      db.booking.findMany({
        where: {
          status: { in: ["CONFIRMED", "COMPLETED"] },
          startTime: { gte: lastMonthStart, lt: monthStart },
        },
        select: { service: { select: { price: true } } },
      }),
      db.booking.aggregate({
        where: { depositPaid: true },
        _sum: { depositAmount: true },
      }),
      db.booking.aggregate({
        where: { depositPaid: true, startTime: { gte: monthStart } },
        _sum: { depositAmount: true },
      }),
      db.booking.aggregate({
        where: { requiresDeposit: true, depositPaid: false },
        _sum: { depositAmount: true },
        _count: { _all: true },
      }),
    ]);

  const revenueMonth = monthRows.reduce(
    (s, r) => s + Number(r.service.price),
    0,
  );
  const revenueLastMonth = lastMonthRows.reduce(
    (s, r) => s + Number(r.service.price),
    0,
  );
  const growth =
    revenueLastMonth === 0
      ? null
      : ((revenueMonth - revenueLastMonth) / revenueLastMonth) * 100;

  // Aggregate service revenue
  const serviceMap = new Map<string, { name: string; value: number }>();
  for (const r of byService) {
    const cur = serviceMap.get(r.service.id) ?? {
      name: r.service.name,
      value: 0,
    };
    cur.value += Number(r.service.price);
    serviceMap.set(r.service.id, cur);
  }
  const serviceRows = Array.from(serviceMap.values()).sort(
    (a, b) => b.value - a.value,
  );
  const serviceTotal = serviceRows.reduce((s, r) => s + r.value, 0);

  // Aggregate stylist revenue
  const stylistMap = new Map<string, { name: string; value: number }>();
  for (const r of byStylist) {
    const cur = stylistMap.get(r.stylist.id) ?? {
      name: r.stylist.user.name,
      value: 0,
    };
    cur.value += Number(r.service.price);
    stylistMap.set(r.stylist.id, cur);
  }
  const stylistRows = Array.from(stylistMap.values()).sort(
    (a, b) => b.value - a.value,
  );
  const stylistTotal = stylistRows.reduce((s, r) => s + r.value, 0);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Income</h1>
        <p className="text-sm text-brand-800">
          Revenue is counted from confirmed + completed bookings only.
        </p>
      </header>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <BigStat label="Revenue — this month" value={money(revenueMonth)}>
          {growth !== null && (
            <span
              className={`text-xs font-semibold ${
                growth >= 0 ? "text-emerald-700" : "text-red-700"
              }`}
            >
              {growth >= 0 ? "▲" : "▼"} {Math.abs(growth).toFixed(1)}% vs last
              month
            </span>
          )}
        </BigStat>
        <BigStat label="Revenue — last month" value={money(revenueLastMonth)} />
        <BigStat
          label="Deposits collected (all time)"
          value={money(Number(depositsAll._sum.depositAmount ?? 0))}
        />
        <BigStat
          label="Deposits collected — this month"
          value={money(Number(depositsMonth._sum.depositAmount ?? 0))}
        />
      </section>

      <section className="rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <div className="text-xs uppercase tracking-wide text-amber-800">
          Deposits pending
        </div>
        <div className="mt-1 flex flex-wrap items-baseline gap-3">
          <div className="text-2xl font-bold text-amber-900">
            {money(Number(pendingDeposits._sum.depositAmount ?? 0))}
          </div>
          <div className="text-sm text-amber-800">
            across {pendingDeposits._count._all} unpaid booking
            {pendingDeposits._count._all === 1 ? "" : "s"}
          </div>
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700">
            Revenue by service
          </h2>
          <ul className="mt-4 space-y-3">
            {serviceRows.map((r) => (
              <li key={r.name}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium">{r.name}</span>
                  <span>{money(r.value)}</span>
                </div>
                <div className="mt-1">
                  <Progress
                    value={serviceTotal === 0 ? 0 : (r.value / serviceTotal) * 100}
                  />
                </div>
              </li>
            ))}
            {serviceRows.length === 0 && (
              <li className="text-sm text-brand-700">No revenue yet.</li>
            )}
          </ul>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700">
            Revenue by stylist
          </h2>
          <ul className="mt-4 space-y-3">
            {stylistRows.map((r) => (
              <li key={r.name}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium">{r.name}</span>
                  <span>{money(r.value)}</span>
                </div>
                <div className="mt-1">
                  <Progress
                    value={stylistTotal === 0 ? 0 : (r.value / stylistTotal) * 100}
                    tone="green"
                  />
                </div>
              </li>
            ))}
            {stylistRows.length === 0 && (
              <li className="text-sm text-brand-700">No revenue yet.</li>
            )}
          </ul>
        </div>
      </section>
    </div>
  );
}

function BigStat({
  label,
  value,
  children,
}: {
  label: string;
  value: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="text-xs uppercase tracking-wide text-brand-700">
        {label}
      </div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
      {children && <div className="mt-1">{children}</div>}
    </div>
  );
}
