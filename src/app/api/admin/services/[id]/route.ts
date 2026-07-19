import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function DELETE(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  // Deleting a Service would cascade to StylistService (see schema) but
  // Bookings link back to it too. Instead of hard-deleting, we detach
  // stylists so no new bookings can be made, and keep existing rows intact.
  const existingBookings = await db.booking.count({
    where: { serviceId: params.id },
  });

  if (existingBookings > 0) {
    await db.stylistService.deleteMany({ where: { serviceId: params.id } });
    return NextResponse.json({
      ok: true,
      note: "Service unlisted (kept because there are past bookings).",
    });
  }

  await db.stylistService.deleteMany({ where: { serviceId: params.id } });
  await db.service.delete({ where: { id: params.id } });
  return NextResponse.json({ ok: true });
}
