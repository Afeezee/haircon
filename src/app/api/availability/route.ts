// GET /api/availability?stylistId=...&serviceId=...&date=YYYY-MM-DD
// Returns the available start times for that combination.
//
// Public read: no auth required so the booking wizard can render slots for
// anonymous visitors deciding whether to sign up.

import { NextResponse } from "next/server";
import { z } from "zod";
import { getAvailableSlots } from "@/lib/availability";
import { parseYmd } from "@/lib/time";

const querySchema = z.object({
  stylistId: z.string().min(1),
  serviceId: z.string().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
});

export async function GET(req: Request) {
  const url = new URL(req.url);
  const parsed = querySchema.safeParse({
    stylistId: url.searchParams.get("stylistId"),
    serviceId: url.searchParams.get("serviceId"),
    date: url.searchParams.get("date"),
  });
  if (!parsed.success) {
    return NextResponse.json({ error: "Bad query" }, { status: 400 });
  }

  const date = parseYmd(parsed.data.date);
  if (!date) return NextResponse.json({ error: "Bad date" }, { status: 400 });

  const slots = await getAvailableSlots({
    stylistId: parsed.data.stylistId,
    serviceId: parsed.data.serviceId,
    date,
  });
  return NextResponse.json({ slots });
}
