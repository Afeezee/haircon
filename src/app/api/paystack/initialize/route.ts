// POST /api/paystack/initialize
// Body: { bookingId }
// Starts a Paystack transaction for the booking's deposit and returns the
// Paystack authorization URL for the client to redirect to.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { initializeTransaction } from "@/lib/paystack";

const schema = z.object({ bookingId: z.string().min(1) });

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Bad input" }, { status: 400 });
  }

  const booking = await db.booking.findUnique({
    where: { id: parsed.data.bookingId },
    include: {
      customer: { select: { id: true, email: true } },
      service: { select: { name: true, price: true } },
    },
  });
  if (!booking) {
    return NextResponse.json({ error: "Booking not found" }, { status: 404 });
  }
  if (booking.customer.id !== session.user.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (!booking.requiresDeposit) {
    return NextResponse.json(
      { error: "This booking doesn't require a deposit" },
      { status: 400 },
    );
  }
  if (booking.depositPaid) {
    return NextResponse.json(
      { error: "Deposit already paid" },
      { status: 400 },
    );
  }
  if (!booking.depositAmount) {
    return NextResponse.json(
      { error: "Deposit amount missing on booking" },
      { status: 500 },
    );
  }

  const origin = new URL(req.url).origin;
  // We embed the booking id in the reference so the webhook can find the
  // booking even if it fires before the browser callback.
  const reference = `hc_${booking.id}_${Date.now()}`;

  try {
    const init = await initializeTransaction({
      amountNgn: Number(booking.depositAmount),
      email: booking.customer.email,
      reference,
      callbackUrl: `${origin}/bookings/${booking.id}/deposit/callback`,
      metadata: {
        bookingId: booking.id,
        serviceName: booking.service.name,
      },
    });

    await db.booking.update({
      where: { id: booking.id },
      data: { paystackRef: init.reference },
    });

    return NextResponse.json({ authorization_url: init.authorization_url });
  } catch (e) {
    const msg = e instanceof Error ? e.message : "Payment provider error";
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
