import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/StatusBadge";
import { money, startOfMonth } from "@/lib/metrics";
import { StylistServicesForm } from "../StylistServicesForm";
import { WorkingHoursForm } from "../WorkingHoursForm";
import { DeleteHoursButton } from "./DeleteHoursButton";

const DAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
];

interface Params {
  params: { id: string };
}

export default async function StaffDetailPage({ params }: Params) {
  const [stylist, services] = await Promise.all([
    db.stylistProfile.findUnique({
      where: { id: params.id },
      include: {
        user: { select: { name: true, email: true, phone: true } },
        services: { include: { service: { select: { id: true, name: true } } } },
        workingHours: { orderBy: { dayOfWeek: "asc" } },
      },
    }),
    db.service.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
  ]);
  if (!stylist) notFound();

  const monthStart = startOfMonth();
  const [bookingsMonth, upcoming, revenueRows, allBookings] = await Promise.all([
    db.booking.count({
      where: { stylistId: stylist.id, startTime: { gte: monthStart } },
    }),
    db.booking.count({
      where: { stylistId: stylist.id, startTime: { gt: new Date() } },
    }),
    db.booking.findMany({
      where: {
        stylistId: stylist.id,
        status: { in: ["CONFIRMED", "COMPLETED"] },
        startTime: { gte: monthStart },
      },
      select: { service: { select: { price: true } } },
    }),
    db.booking.findMany({
      where: { stylistId: stylist.id },
      orderBy: { startTime: "desc" },
      take: 15,
      include: {
        service: { select: { name: true } },
        customer: { select: { name: true } },
      },
    }),
  ]);
  const revenueMonth = revenueRows.reduce(
    (s, r) => s + Number(r.service.price),
    0,
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/stylists"
          className="text-xs text-brand-700 hover:underline"
        >
          ← Staff
        </Link>
        <h1 className="mt-2 text-3xl font-bold">{stylist.user.name}</h1>
        <p className="text-sm text-brand-800">
          {stylist.user.email} · {stylist.user.phone ?? "no phone"}
        </p>
        {stylist.bio && (
          <p className="mt-2 max-w-2xl text-sm text-brand-800">{stylist.bio}</p>
        )}
      </div>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Bookings this month" value={bookingsMonth} />
        <Stat label="Upcoming" value={upcoming} />
        <Stat label="Revenue this month" value={money(revenueMonth)} />
        <Stat
          label="Services offered"
          value={stylist.services.length}
        />
      </section>

      <section className="grid gap-4 lg:grid-cols-2">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700">
            Services this stylist performs
          </h2>
          <StylistServicesForm
            stylistId={stylist.id}
            allServices={services}
            selectedIds={stylist.services.map((x) => x.service.id)}
          />
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700">
            Working hours
          </h2>
          <ul className="mt-3 space-y-1 text-sm">
            {stylist.workingHours.length === 0 && (
              <li className="text-brand-700">Not set — add a day below.</li>
            )}
            {stylist.workingHours.map((w) => (
              <li
                key={w.id}
                className="flex items-center justify-between rounded-md bg-brand-50 px-3 py-1.5"
              >
                <span>
                  <span className="font-medium">{DAYS[w.dayOfWeek]}</span>:{" "}
                  {w.startTime}–{w.endTime}
                </span>
                <DeleteHoursButton hoursId={w.id} />
              </li>
            ))}
          </ul>
          <WorkingHoursForm stylistId={stylist.id} />
        </div>
      </section>

      <section>
        <h2 className="text-lg font-semibold">Recent bookings</h2>
        <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-brand-100 text-left text-xs uppercase tracking-wide text-brand-700">
              <tr>
                <th className="px-4 py-2">When</th>
                <th className="px-4 py-2">Service</th>
                <th className="px-4 py-2">Customer</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {allBookings.map((b) => (
                <tr key={b.id} className="border-t border-brand-100">
                  <td className="px-4 py-2">
                    {b.startTime.toLocaleString("en-NG")}
                  </td>
                  <td className="px-4 py-2">{b.service.name}</td>
                  <td className="px-4 py-2">{b.customer.name}</td>
                  <td className="px-4 py-2">
                    <StatusBadge status={b.status} />
                  </td>
                  <td className="px-4 py-2">
                    <Link
                      href={`/bookings/${b.id}`}
                      className="text-brand-700 underline"
                    >
                      Open
                    </Link>
                  </td>
                </tr>
              ))}
              {allBookings.length === 0 && (
                <tr>
                  <td
                    colSpan={5}
                    className="px-4 py-6 text-center text-sm text-brand-700"
                  >
                    No bookings for this stylist yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-2xl bg-white p-4 shadow-sm">
      <div className="text-xs uppercase tracking-wide text-brand-700">
        {label}
      </div>
      <div className="mt-1 text-2xl font-bold">{value}</div>
    </div>
  );
}
