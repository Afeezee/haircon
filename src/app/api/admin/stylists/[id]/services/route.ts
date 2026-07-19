import { NextResponse } from "next/server";
import { z } from "zod";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";

const schema = z.object({ serviceIds: z.array(z.string().min(1)) });

export async function PUT(
  req: Request,
  { params }: { params: { id: string } },
) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }
  const parsed = schema.safeParse(await req.json().catch(() => ({})));
  if (!parsed.success) {
    return NextResponse.json({ error: "Bad input" }, { status: 400 });
  }
  await db.$transaction([
    db.stylistService.deleteMany({ where: { stylistId: params.id } }),
    db.stylistService.createMany({
      data: parsed.data.serviceIds.map((serviceId) => ({
        stylistId: params.id,
        serviceId,
      })),
      skipDuplicates: true,
    }),
  ]);
  return NextResponse.json({ ok: true });
}
