import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

export async function POST(
  _req: Request,
  { params }: { params: { id: string } },
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const updated = await db.user.updateMany({
    where: { id: params.id, role: "CUSTOMER" },
    data: { noShowCount: 0 },
  });
  if (updated.count === 0) {
    return NextResponse.json({ error: "Not a customer" }, { status: 404 });
  }
  return NextResponse.json({ ok: true });
}
