// Paystack redirects here with ?reference=... after payment. We verify the
// transaction server-side, mark the deposit paid, and confirm the booking.
// The webhook (/api/paystack/webhook) is the belt to this braces — either
// path completes the flow, and both are idempotent.

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { verifyTransaction } from "@/lib/paystack";
import { sendBookingConfirmed } from "@/lib/email";

export default async function DepositCallbackPage({
  params,
  searchParams,
}: {
  params: { id: string };
  searchParams: { reference?: string; trxref?: string };
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    redirect(`/login?callbackUrl=/bookings/${params.id}`);
  }

  const booking = await db.booking.findUnique({
    where: { id: params.id },
    include: {
      customer: { select: { id: true, email: true, name: true } },
      service: { select: { name: true } },
      stylist: { include: { user: { select: { name: true } } } },
    },
  });
  if (!booking) notFound();
  if (booking.customer.id !== session.user.id) notFound();

  const reference = searchParams.reference ?? searchParams.trxref;
  let error: string | null = null;

  if (booking.depositPaid) {
    // Already handled (perhaps by the webhook).
  } else if (!reference) {
    error = "Missing payment reference.";
  } else if (booking.paystackRef && booking.paystackRef !== reference) {
    error = "Payment reference does not match this booking.";
  } else {
    try {
      const result = await verifyTransaction(reference);
      if (result.status !== "success") {
        error = `Paystack reported the payment as ${result.status}.`;
      } else {
        await db.booking.update({
          where: { id: booking.id },
          data: { depositPaid: true, status: "CONFIRMED" },
        });
        await sendBookingConfirmed({
          to: booking.customer.email,
          customerName: booking.customer.name,
          serviceName: booking.service.name,
          stylistName: booking.stylist.user.name,
          startTime: booking.startTime,
        }).catch(() => undefined);
      }
    } catch (e) {
      error = e instanceof Error ? e.message : "Could not verify payment.";
    }
  }

  const ok = !error;

  return (
    <div className="mx-auto max-w-lg rounded-xl bg-white p-6 shadow-sm">
      {ok ? (
        <>
          <h1 className="text-2xl font-bold text-emerald-800">
            Deposit received
          </h1>
          <p className="mt-2 text-brand-800">
            Your booking for {booking.service.name} on{" "}
            {booking.startTime.toLocaleString()} is confirmed.
          </p>
        </>
      ) : (
        <>
          <h1 className="text-2xl font-bold text-red-800">
            We couldn&apos;t confirm your payment
          </h1>
          <p className="mt-2 text-brand-800">{error}</p>
        </>
      )}
      <div className="mt-6 flex gap-3">
        <Link
          href={`/bookings/${booking.id}`}
          className="rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
        >
          View booking
        </Link>
        <Link
          href="/bookings"
          className="rounded-md border border-brand-300 px-4 py-2 text-sm font-semibold hover:bg-brand-100"
        >
          All my bookings
        </Link>
      </div>
    </div>
  );
}
