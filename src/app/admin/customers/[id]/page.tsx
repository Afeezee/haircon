import Link from "next/link";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/StatusBadge";
import { money } from "@/lib/metrics";
import { ResetNoShowButton } from "./ResetNoShowButton";

interface Params {
  params: { id: string };
}

export default async function CustomerDetailPage({ params }: Params) {
  const customer = await db.user.findUnique({
    where: { id: params.id, role: "CUSTOMER" },
    include: {
      bookings: {
        orderBy: { startTime: "desc" },
        include: {
          service: { select: { name: true, price: true } },
          stylist: { include: { user: { select: { name: true } } } },
        },
      },
    },
  });
  if (!customer) notFound();

  const done = customer.bookings.filter(
    (b) => b.status === "COMPLETED" || b.status === "CONFIRMED",
  );
  const spend = done.reduce((s, b) => s + Number(b.service.price), 0);
  const upcoming = customer.bookings.filter(
    (b) => b.startTime > new Date() && b.status !== "CANCELLED",
  );

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/admin/customers"
          className="text-xs text-brand-700 hover:underline"
        >
          ← Customers
        </Link>
        <h1 className="mt-2 text-3xl font-bold">{customer.name}</h1>
        <p className="text-sm text-brand-800">
          {customer.email} · {customer.phone ?? "no phone on file"} · joined{" "}
          {customer.createdAt.toLocaleDateString("en-NG")}
        </p>
      </div>

      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Total bookings" value={customer.bookings.length} />
        <StatCard label="Upcoming" value={upcoming.length} />
        <StatCard label="Total spend" value={money(spend)} />
        <StatCard
          label="No-shows"
          value={customer.noShowCount}
          highlight={customer.noShowCount > 0}
        />
      </section>

      {customer.noShowCount > 0 && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm">
          <div>
            <div className="font-semibold text-amber-900">
              This customer is currently flagged
            </div>
            <p className="text-amber-800">
              They will be required to pay a deposit on every future booking
              because of the {customer.noShowCount} prior no-show
              {customer.noShowCount === 1 ? "" : "s"}. Reset only if you&apos;ve
              spoken to them and agreed to give them another chance.
            </p>
          </div>
          <ResetNoShowButton customerId={customer.id} />
        </div>
      )}

      <section>
        <h2 className="text-lg font-semibold">Bookings</h2>
        <div className="mt-3 overflow-x-auto rounded-2xl bg-white shadow-sm">
          <table className="min-w-full text-sm">
            <thead className="bg-brand-100 text-left text-xs uppercase tracking-wide text-brand-700">
              <tr>
                <th className="px-4 py-2">When</th>
                <th className="px-4 py-2">Service</th>
                <th className="px-4 py-2">Stylist</th>
                <th className="px-4 py-2">Price</th>
                <th className="px-4 py-2">Deposit</th>
                <th className="px-4 py-2">Status</th>
                <th className="px-4 py-2" />
              </tr>
            </thead>
            <tbody>
              {customer.bookings.map((b) => (
                <tr key={b.id} className="border-t border-brand-100">
                  <td className="px-4 py-2">
                    {b.startTime.toLocaleString("en-NG")}
                  </td>
                  <td className="px-4 py-2">{b.service.name}</td>
                  <td className="px-4 py-2">{b.stylist.user.name}</td>
                  <td className="px-4 py-2">{money(Number(b.service.price))}</td>
                  <td className="px-4 py-2">
                    {b.requiresDeposit
                      ? b.depositPaid
                        ? "Paid"
                        : "Pending"
                      : "—"}
                  </td>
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
              {customer.bookings.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-4 py-6 text-center text-sm text-brand-700"
                  >
                    No bookings yet.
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

function StatCard({
  label,
  value,
  highlight,
}: {
  label: string;
  value: string | number;
  highlight?: boolean;
}) {
  return (
    <div
      className={`rounded-2xl bg-white p-4 shadow-sm ${
        highlight ? "border border-red-200" : ""
      }`}
    >
      <div className="text-xs uppercase tracking-wide text-brand-700">
        {label}
      </div>
      <div
        className={`mt-1 text-2xl font-bold ${
          highlight ? "text-red-700" : ""
        }`}
      >
        {value}
      </div>
    </div>
  );
}
