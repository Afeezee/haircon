// Customer's own bookings. The middleware already guards /bookings.

import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/StatusBadge";

export default async function MyBookingsPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/bookings");

  const bookings = await db.booking.findMany({
    where: { customerId: session.user.id },
    orderBy: { startTime: "desc" },
    include: {
      service: { select: { name: true, price: true, durationMinutes: true } },
      stylist: { include: { user: { select: { name: true } } } },
    },
  });

  return (
    <div>
      <h1 className="text-3xl font-bold">My bookings</h1>
      <p className="mt-2 text-brand-800">
        {bookings.length === 0
          ? "You haven't made a booking yet."
          : "Everything you've booked with us."}
      </p>

      <ul className="mt-6 space-y-3">
        {bookings.map((b) => (
          <li
            key={b.id}
            className="rounded-xl bg-white p-4 shadow-sm md:flex md:items-center md:justify-between"
          >
            <div>
              <div className="font-semibold">{b.service.name}</div>
              <div className="text-sm text-brand-800">
                with {b.stylist.user.name}
              </div>
              <div className="text-sm text-brand-700">
                {b.startTime.toLocaleString()} — {b.service.durationMinutes} min
              </div>
              {b.requiresDeposit && !b.depositPaid && (
                <div className="mt-1 text-xs text-amber-700">
                  Deposit of ₦{b.depositAmount?.toString()} required to confirm.
                </div>
              )}
            </div>
            <div className="mt-3 flex items-center gap-3 md:mt-0">
              <StatusBadge status={b.status} />
              {b.requiresDeposit && !b.depositPaid && (
                <Link
                  href={`/bookings/${b.id}/deposit`}
                  className="rounded-md bg-brand-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-brand-700"
                >
                  Pay deposit
                </Link>
              )}
              <Link
                href={`/bookings/${b.id}`}
                className="text-sm text-brand-700 underline"
              >
                View
              </Link>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
