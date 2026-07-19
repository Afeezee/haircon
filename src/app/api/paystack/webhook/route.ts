// POST /api/paystack/webhook
// Paystack posts signed events here. We only care about `charge.success`
// events for deposits. Signature: HMAC-SHA512 with PAYSTACK_SECRET_KEY.
//
// The webhook is best-effort — the primary confirmation path is the browser
// callback (`/bookings/[id]/deposit/callback`) which calls Paystack's verify
// endpoint. This webhook exists so that a customer who closes the browser
// before redirect still has their booking confirmed.

import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { db } from "@/lib/db";
import { sendBookingConfirmed } from "@/lib/email";

export async function POST(req: Request) {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    return NextResponse.json({ error: "Not configured" }, { status: 500 });
  }

  const raw = await req.text();
  const signature = req.headers.get("x-paystack-signature");
  const expected = crypto
    .createHmac("sha512", secret)
    .update(raw)
    .digest("hex");

  if (!signature || signature !== expected) {
    return NextResponse.json({ error: "Bad signature" }, { status: 401 });
  }

  let event: {
    event?: string;
    data?: { reference?: string; status?: string };
  };
  try {
    event = JSON.parse(raw);
  } catch {
    return NextResponse.json({ error: "Bad JSON" }, { status: 400 });
  }

  if (event.event !== "charge.success" || event.data?.status !== "success") {
    // Any other event type is acknowledged but not processed.
    return NextResponse.json({ ok: true });
  }

  const reference = event.data.reference;
  if (!reference) {
    return NextResponse.json({ error: "No reference" }, { status: 400 });
  }

  const booking = await db.booking.findFirst({
    where: { paystackRef: reference },
    include: {
      customer: { select: { email: true, name: true } },
      service: { select: { name: true } },
      stylist: { include: { user: { select: { name: true } } } },
    },
  });
  if (!booking) {
    // Reference we don't recognise — return 200 so Paystack doesn't retry.
    return NextResponse.json({ ok: true });
  }
  if (booking.depositPaid) {
    return NextResponse.json({ ok: true });
  }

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

  return NextResponse.json({ ok: true });
}
