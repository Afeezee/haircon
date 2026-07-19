// POST /api/bookings — create a booking.
//
// Flow:
//   1. Auth required (customer only).
//   2. Validate payload with Zod.
//   3. Confirm the stylist actually performs this service.
//   4. Re-derive the booking window from the service duration on the server —
//      the client only sends startISO. Trusting a client-supplied endISO would
//      let a smart user shorten a 4-hour booking to 30 minutes.
//   5. Re-check the slot is still free (someone else may have grabbed it in
//      the seconds since the picker rendered).
//   6. Evaluate the risk rule to freeze `requiresDeposit` + `depositAmount`.
//   7. Create the booking. If a deposit is required it stays PENDING; if not,
//      confirm immediately.
//
// GET /api/bookings — list the current user's bookings.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { addMinutes, combine, parseYmd } from "@/lib/time";
import { isSlotStillFree } from "@/lib/availability";
import { evaluateRisk } from "@/lib/risk";
import { sendBookingConfirmed, sendBookingCreated } from "@/lib/email";

const createSchema = z.object({
  stylistId: z.string().min(1),
  serviceId: z.string().min(1),
  // "YYYY-MM-DD"
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  // "HH:mm"
  startTime: z.string().regex(/^\d{2}:\d{2}$/),
});

export async function POST(req: Request) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  if (session.user.role !== "CUSTOMER") {
    // Stylists/admins book from the dashboard side — not from this endpoint.
    return NextResponse.json(
      { error: "Only customer accounts can book here" },
      { status: 403 },
    );
  }

  let body: unknown;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const parsed = createSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Invalid input" },
      { status: 400 },
    );
  }
  const { stylistId, serviceId, date, startTime } = parsed.data;

  // ---- Verify the stylist ↔ service relationship
  const tag = await db.stylistService.findUnique({
    where: { stylistId_serviceId: { stylistId, serviceId } },
    include: { service: { select: { durationMinutes: true, price: true } } },
  });
  if (!tag) {
    return NextResponse.json(
      { error: "This stylist does not perform that service" },
      { status: 400 },
    );
  }

  // ---- Derive the concrete window on the server, from the service duration
  const day = parseYmd(date);
  if (!day) {
    return NextResponse.json({ error: "Bad date" }, { status: 400 });
  }
  const start = combine(day, startTime);
  const end = addMinutes(start, tag.service.durationMinutes);

  if (start.getTime() <= Date.now()) {
    return NextResponse.json(
      { error: "That time is already in the past" },
      { status: 400 },
    );
  }

  // ---- Re-check availability at commit time
  const free = await isSlotStillFree(stylistId, start, end);
  if (!free) {
    return NextResponse.json(
      { error: "Someone else just booked that time. Please pick another." },
      { status: 409 },
    );
  }

  // ---- Risk rule → frozen onto the row
  const risk = await evaluateRisk({
    customerId: session.user.id,
    servicePrice: tag.service.price,
  });

  const booking = await db.booking.create({
    data: {
      customerId: session.user.id,
      stylistId,
      serviceId,
      startTime: start,
      endTime: end,
      status: risk.requiresDeposit ? "PENDING" : "CONFIRMED",
      requiresDeposit: risk.requiresDeposit,
      depositPaid: false,
      depositAmount: risk.requiresDeposit ? risk.depositAmount : null,
    },
    include: {
      customer: { select: { email: true, name: true } },
      service: { select: { name: true } },
      stylist: { include: { user: { select: { name: true } } } },
    },
  });

  // Fire-and-forget notifications — never let a mail failure block the flow.
  if (booking.requiresDeposit) {
    await sendBookingCreated({
      to: booking.customer.email,
      customerName: booking.customer.name,
      serviceName: booking.service.name,
      stylistName: booking.stylist.user.name,
      startTime: booking.startTime,
    }).catch(() => undefined);
  } else {
    await sendBookingConfirmed({
      to: booking.customer.email,
      customerName: booking.customer.name,
      serviceName: booking.service.name,
      stylistName: booking.stylist.user.name,
      startTime: booking.startTime,
    }).catch(() => undefined);
  }

  return NextResponse.json(
    {
      booking: {
        id: booking.id,
        status: booking.status,
        requiresDeposit: booking.requiresDeposit,
        depositAmount: booking.depositAmount,
      },
      risk: {
        requiresDeposit: risk.requiresDeposit,
        depositAmount: risk.depositAmount,
        reasons: risk.reasons,
      },
    },
    { status: 201 },
  );
}

export async function GET() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }
  const bookings = await db.booking.findMany({
    where: { customerId: session.user.id },
    orderBy: { startTime: "desc" },
    include: {
      service: { select: { name: true, durationMinutes: true, price: true } },
      stylist: { include: { user: { select: { name: true } } } },
    },
  });
  return NextResponse.json({ bookings });
}
