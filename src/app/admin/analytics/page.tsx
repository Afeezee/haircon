// Operational analytics — bookings volume, no-show + deposit conversion
// trends, most popular services, busiest days-of-week.

import { db } from "@/lib/db";
import { BarChart, Progress } from "@/components/Chart";
import {
  bookingsPerDay,
  depositConversion,
  noShowRate,
  startOfDay,
} from "@/lib/metrics";

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default async function AnalyticsPage() {
  const from30 = startOfDay();
  from30.setDate(from30.getDate() - 29);

  const [
    daily,
    noShow,
    depositConv,
    byService,
    byDow,
    statusCounts,
  ] = await Promise.all([
    bookingsPerDay(30),
    noShowRate(),
    depositConversion(),
    db.booking.findMany({
      where: { createdAt: { gte: from30 } },
      select: { service: { select: { id: true, name: true } } },
    }),
    db.booking.findMany({
      where: { createdAt: { gte: from30 } },
      select: { startTime: true },
    }),
    db.booking.groupBy({
      by: ["status"],
      _count: { _all: true },
    }),
  ]);

  // Top services (last 30 days)
  const svcMap = new Map<string, { name: string; count: number }>();
  for (const r of byService) {
    const cur = svcMap.get(r.service.id) ?? { name: r.service.name, count: 0 };
    cur.count++;
    svcMap.set(r.service.id, cur);
  }
  const topServices = Array.from(svcMap.values())
    .sort((a, b) => b.count - a.count)
    .slice(0, 6);
  const topMax = topServices[0]?.count ?? 1;

  // Bookings by day-of-week
  const dowCounts = new Array(7).fill(0) as number[];
  for (const b of byDow) dowCounts[b.startTime.getDay()]++;
  const dowChart = DOW.map((label, i) => ({ label, value: dowCounts[i] }));

  const statusMap: Record<string, number> = {
    PENDING: 0,
    CONFIRMED: 0,
    COMPLETED: 0,
    CANCELLED: 0,
    NO_SHOW: 0,
  };
  for (const r of statusCounts) statusMap[r.status] = r._count._all;
  const totalStatuses = Object.values(statusMap).reduce((s, n) => s + n, 0);

  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold">Analytics</h1>
        <p className="text-sm text-brand-800">
          Health check for the salon — spotting drop-offs early.
        </p>
      </header>

      <section className="grid gap-4 lg:grid-cols-3">
        <div className="rounded-2xl bg-white p-5 shadow-sm lg:col-span-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700">
            Bookings created — last 30 days
          </h2>
          <div className="mt-4">
            <BarChart data={daily} height={200} />
          </div>
        </div>

        <div className="space-y-3">
          <RatePanel
            label="No-show rate"
            rate={noShow.rate}
            sub={`${noShow.noShow} no-shows / ${noShow.completed} completed`}
            tone={noShow.rate > 0.15 ? "red" : "green"}
          />
          <RatePanel
            label="Deposit conversion"
            rate={depositConv.rate}
            sub={`${depositConv.paid} / ${depositConv.required} required deposits paid`}
            tone={depositConv.rate < 0.5 ? "amber" : "green"}
          />
        </div>
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700">
            Most popular services — last 30 days
          </h2>
          <ul className="mt-4 space-y-3">
            {topServices.map((s) => (
              <li key={s.name}>
                <div className="flex items-baseline justify-between text-sm">
                  <span className="font-medium">{s.name}</span>
                  <span>{s.count}</span>
                </div>
                <Progress value={(s.count / topMax) * 100} />
              </li>
            ))}
            {topServices.length === 0 && (
              <li className="text-sm text-brand-700">
                No bookings yet in the last 30 days.
              </li>
            )}
          </ul>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700">
            Busiest days of the week
          </h2>
          <div className="mt-4">
            <BarChart data={dowChart} height={160} />
          </div>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700">
          Booking status mix (all time)
        </h2>
        <ul className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {Object.entries(statusMap).map(([status, n]) => {
            const pct = totalStatuses === 0 ? 0 : (n / totalStatuses) * 100;
            return (
              <li key={status} className="rounded-lg border border-brand-100 p-3">
                <div className="text-xs font-semibold text-brand-700">
                  {status}
                </div>
                <div className="mt-1 text-xl font-bold">{n}</div>
                <div className="mt-2">
                  <Progress
                    value={pct}
                    tone={
                      status === "COMPLETED"
                        ? "green"
                        : status === "NO_SHOW"
                          ? "red"
                          : status === "CANCELLED"
                            ? "amber"
                            : "brand"
                    }
                  />
                </div>
                <div className="mt-1 text-xs text-brand-700">
                  {pct.toFixed(1)}%
                </div>
              </li>
            );
          })}
        </ul>
      </section>
    </div>
  );
}

function RatePanel({
  label,
  rate,
  sub,
  tone,
}: {
  label: string;
  rate: number;
  sub: string;
  tone: "brand" | "green" | "red" | "amber";
}) {
  return (
    <div className="rounded-2xl bg-white p-5 shadow-sm">
      <div className="text-xs uppercase tracking-wide text-brand-700">
        {label}
      </div>
      <div className="mt-1 text-2xl font-bold">
        {Math.round(rate * 100)}%
      </div>
      <div className="mt-3">
        <Progress value={rate * 100} tone={tone} />
      </div>
      <div className="mt-2 text-xs text-brand-700">{sub}</div>
    </div>
  );
}
