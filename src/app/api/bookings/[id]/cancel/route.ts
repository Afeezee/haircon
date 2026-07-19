// POST /api/bookings/:id/cancel
// Customer (booking owner) or admin can cancel any not-yet-completed booking.

import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { sendBookingCancelled } from "@/lib/email";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const booking = await db.booking.findUnique({
    where: { id: params.id },
    include: {
      customer: { select: { email: true, name: true } },
      service: { select: { name: true } },
      stylist: { include: { user: { select: { name: true } } } },
    },
  });
  if (!booking) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const isOwner = booking.customerId === session.user.id;
  const isAdmin = session.user.role === "ADMIN";
  if (!isOwner && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (booking.status === "COMPLETED" || booking.status === "CANCELLED") {
    return NextResponse.json(
      { error: `Booking is already ${booking.status.toLowerCase()}` },
      { status: 400 },
    );
  }

  await db.booking.update({
    where: { id: booking.id },
    data: { status: "CANCELLED" },
  });

  await sendBookingCancelled({
    to: booking.customer.email,
    customerName: booking.customer.name,
    serviceName: booking.service.name,
    stylistName: booking.stylist.user.name,
    startTime: booking.startTime,
  }).catch(() => undefined);

  return NextResponse.json({ ok: true });
}
