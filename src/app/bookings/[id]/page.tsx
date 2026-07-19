import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/StatusBadge";
import { CancelButton } from "./CancelButton";

interface Params {
  params: { id: string };
  searchParams: { confirmed?: string };
}

export default async function BookingDetailPage({
  params,
  searchParams,
}: Params) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/bookings/${params.id}`);
  }

  const booking = await db.booking.findUnique({
    where: { id: params.id },
    include: {
      service: true,
      stylist: { include: { user: { select: { name: true, email: true } } } },
      customer: { select: { id: true, name: true, email: true } },
    },
  });
  if (!booking) notFound();

  // Only the customer, an assigned stylist, or an admin can view.
  const isOwner = booking.customer.id === session.user.id;
  const isAdmin = session.user.role === "ADMIN";
  const isThisStylist = session.user.role === "STYLIST";
  if (!isOwner && !isAdmin && !isThisStylist) notFound();

  return (
    <div className="mx-auto max-w-2xl">
      {searchParams.confirmed && (
        <div className="mb-4 rounded-md border border-emerald-300 bg-emerald-50 p-3 text-sm text-emerald-800">
          Booking confirmed — see you then.
        </div>
      )}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">{booking.service.name}</h1>
          <p className="text-brand-800">with {booking.stylist.user.name}</p>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      <dl className="mt-6 grid gap-3 rounded-xl bg-white p-5 text-sm shadow-sm sm:grid-cols-2">
        <Row label="When" value={booking.startTime.toLocaleString()} />
        <Row label="Duration" value={`${booking.service.durationMinutes} min`} />
        <Row label="Ends" value={booking.endTime.toLocaleString()} />
        <Row label="Price" value={`₦${booking.service.price.toString()}`} />
        <Row
          label="Requires deposit"
          value={booking.requiresDeposit ? "Yes" : "No"}
        />
        {booking.requiresDeposit && (
          <>
            <Row
              label="Deposit amount"
              value={`₦${booking.depositAmount?.toString() ?? "-"}`}
            />
            <Row
              label="Deposit paid"
              value={booking.depositPaid ? "Yes" : "Not yet"}
            />
          </>
        )}
      </dl>

      <div className="mt-6 flex flex-wrap gap-3">
        {booking.requiresDeposit && !booking.depositPaid && (
          <Link
            href={`/bookings/${booking.id}/deposit`}
            className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Pay deposit
          </Link>
        )}
        {(isOwner || isAdmin) &&
          (booking.status === "PENDING" || booking.status === "CONFIRMED") && (
            <CancelButton bookingId={booking.id} />
          )}
        <Link
          href={isOwner ? "/bookings" : isAdmin ? "/admin" : "/stylist"}
          className="rounded-md border border-brand-300 px-4 py-2 text-sm font-semibold hover:bg-brand-100"
        >
          Back
        </Link>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-brand-700">{label}</dt>
      <dd className="mt-0.5 font-medium">{value}</dd>
    </div>
  );
}
