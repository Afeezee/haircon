import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import Link from "next/link";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/StatusBadge";

export default async function AllBookingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/admin/bookings");

  const bookings = await db.booking.findMany({
    orderBy: { startTime: "desc" },
    take: 200,
    include: {
      customer: { select: { name: true, email: true } },
      stylist: { include: { user: { select: { name: true } } } },
      service: { select: { name: true } },
    },
  });

  return (
    <div>
      <h1 className="text-3xl font-bold">All bookings</h1>
      <div className="mt-6 overflow-x-auto rounded-xl bg-white shadow-sm">
        <table className="min-w-full text-sm">
          <thead className="bg-brand-100 text-left text-xs uppercase tracking-wide text-brand-700">
            <tr>
              <th className="px-4 py-2">When</th>
              <th className="px-4 py-2">Service</th>
              <th className="px-4 py-2">Customer</th>
              <th className="px-4 py-2">Stylist</th>
              <th className="px-4 py-2">Deposit</th>
              <th className="px-4 py-2">Status</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {bookings.map((b) => (
              <tr key={b.id} className="border-t border-brand-100">
                <td className="px-4 py-2">{b.startTime.toLocaleString()}</td>
                <td className="px-4 py-2">{b.service.name}</td>
                <td className="px-4 py-2">{b.customer.name}</td>
                <td className="px-4 py-2">{b.stylist.user.name}</td>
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
                    View
                  </Link>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
