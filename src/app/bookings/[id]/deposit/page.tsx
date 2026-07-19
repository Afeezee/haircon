// Deposit landing page — shows why a deposit is required, then the
// "Pay with Paystack" button which starts the transaction.

import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { evaluateRisk } from "@/lib/risk";
import { DepositButton } from "./DepositButton";

export default async function DepositPage({
  params,
}: {
  params: { id: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/bookings/${params.id}/deposit`);
  }

  const booking = await db.booking.findUnique({
    where: { id: params.id },
    include: {
      customer: { select: { id: true } },
      service: { select: { name: true, price: true, durationMinutes: true } },
      stylist: { include: { user: { select: { name: true } } } },
    },
  });
  if (!booking) notFound();
  if (booking.customer.id !== session.user.id) notFound();

  // Re-run the risk evaluation to explain the decision to the customer.
  // The stored reasons/amount on the row are the source of truth for what
  // they actually owe — this is just for the human-readable copy.
  const risk = await evaluateRisk({
    customerId: session.user.id,
    servicePrice: booking.service.price,
  });

  if (booking.depositPaid) {
    return (
      <div className="mx-auto max-w-lg rounded-xl bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">Deposit already paid</h1>
        <p className="mt-2 text-sm text-brand-800">
          Your booking is confirmed. See you at your appointment.
        </p>
      </div>
    );
  }
  if (!booking.requiresDeposit) {
    return (
      <div className="mx-auto max-w-lg rounded-xl bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">No deposit required</h1>
        <p className="mt-2 text-sm text-brand-800">
          This booking doesn&apos;t need a deposit.
        </p>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-lg">
      <h1 className="text-2xl font-bold">Secure your booking</h1>
      <p className="mt-1 text-brand-800">
        {booking.service.name} with {booking.stylist.user.name} —{" "}
        {booking.startTime.toLocaleString()}
      </p>

      <div className="mt-4 rounded-xl bg-white p-5 shadow-sm">
        <div className="flex items-baseline justify-between">
          <div>
            <div className="text-xs uppercase tracking-wide text-brand-700">
              Deposit
            </div>
            <div className="text-2xl font-bold">
              ₦{booking.depositAmount?.toString()}
            </div>
          </div>
          <div className="text-right">
            <div className="text-xs uppercase tracking-wide text-brand-700">
              Service price
            </div>
            <div className="text-brand-900">
              ₦{booking.service.price.toString()}
            </div>
          </div>
        </div>

        <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-3 text-sm">
          <p className="font-medium text-amber-900">
            Why a deposit is required
          </p>
          <ul className="mt-1 list-disc pl-5 text-amber-900">
            {risk.reasons.map((r) => (
              <li key={r}>{r}</li>
            ))}
          </ul>
        </div>

        <DepositButton bookingId={booking.id} />
      </div>
    </div>
  );
}
