// POST /api/bookings/:id/status
// Body: { status: "COMPLETED" | "NO_SHOW" }
//
// Only the assigned stylist or an admin can call this. Marking a booking as
// NO_SHOW is what wires the second academic contribution together — it
// increments the customer's noShowCount, and the risk rule in
// src/lib/risk.ts then requires a deposit for future bookings.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

const schema = z.object({
  status: z.enum(["COMPLETED", "NO_SHOW"]),
});

export async function POST(
  req: Request,
  { params }: { params: { id: string } },
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) {
    return NextResponse.json({ error: "Sign in required" }, { status: 401 });
  }

  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Bad status" }, { status: 400 });
  }

  const booking = await db.booking.findUnique({
    where: { id: params.id },
    include: { stylist: { select: { userId: true } } },
  });
  if (!booking) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
  const isStylistOwner =
    session.user.role === "STYLIST" && booking.stylist.userId === session.user.id;
  const isAdmin = session.user.role === "ADMIN";
  if (!isStylistOwner && !isAdmin) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  if (
    booking.status === "COMPLETED" ||
    booking.status === "CANCELLED" ||
    booking.status === "NO_SHOW"
  ) {
    return NextResponse.json(
      { error: `Booking is already ${booking.status.toLowerCase()}` },
      { status: 400 },
    );
  }

  // Wrap in a transaction so the no-show counter can't drift from the booking.
  await db.$transaction(async (tx) => {
    await tx.booking.update({
      where: { id: booking.id },
      data: { status: parsed.data.status },
    });
    if (parsed.data.status === "NO_SHOW") {
      await tx.user.update({
        where: { id: booking.customerId },
        data: { noShowCount: { increment: 1 } },
      });
    }
  });

  return NextResponse.json({ ok: true });
}
