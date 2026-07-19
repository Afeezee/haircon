// -----------------------------------------------------------------------------
// Duration-aware availability engine.
//
// This is one of the two academic contributions of Haircon. It deliberately
// does NOT bucket the day into fixed 30-minute slots. Instead:
//
//   1. Pull all working-hour windows for the stylist on the requested day.
//   2. Pull all of that stylist's bookings that overlap the requested day
//      (excluding CANCELLED and NO_SHOW — those free the calendar back up).
//   3. For each working window, walk a fine-grained scan grid
//      (SLOT_GRANULARITY_MINUTES) as candidate *start* times. A candidate is
//      valid iff [start, start+serviceDuration) fits inside the working window
//      AND does not overlap any existing booking.
//   4. Drop candidates already in the past (for today).
//
// Because the check uses the concrete service duration, a 4-hour braids
// service and a 20-minute trim ask completely different questions of the same
// stylist calendar — which is the point.
// -----------------------------------------------------------------------------

import { db } from "@/lib/db";
import {
  SLOT_GRANULARITY_MINUTES,
  addMinutes,
  combine,
  dayOfWeek,
  overlaps,
  startOfDay,
} from "@/lib/time";

export interface Slot {
  /** ISO string, local-time semantics preserved (Prisma returns UTC anyway). */
  startISO: string;
  endISO: string;
  /** "HH:mm" for the picker UI. */
  label: string;
}

export interface AvailabilityInput {
  stylistId: string;
  serviceId: string;
  date: Date; // any Date on the target day; we zero it out
}

export async function getAvailableSlots({
  stylistId,
  serviceId,
  date,
}: AvailabilityInput): Promise<Slot[]> {
  const day = startOfDay(date);
  const dow = dayOfWeek(day);
  const now = new Date();

  // 1. Service duration — the pivot the whole feature exists for.
  const service = await db.service.findUnique({
    where: { id: serviceId },
    select: { durationMinutes: true },
  });
  if (!service) return [];

  // 2. Working windows for that stylist on that weekday.
  const windows = await db.workingHours.findMany({
    where: { stylistId, dayOfWeek: dow },
    orderBy: { startTime: "asc" },
  });
  if (windows.length === 0) return [];

  // 3. Existing bookings that intersect [day, day+1). We fetch a slightly
  //    wider window so a booking that started yesterday and spills into today
  //    (unusual but possible on a very long service) is still considered.
  const dayEnd = addMinutes(day, 24 * 60);
  const bookings = await db.booking.findMany({
    where: {
      stylistId,
      status: { in: ["PENDING", "CONFIRMED", "COMPLETED"] },
      // startTime < dayEnd AND endTime > day  →  overlaps this day
      startTime: { lt: dayEnd },
      endTime: { gt: day },
    },
    select: { startTime: true, endTime: true },
  });

  const slots: Slot[] = [];
  const duration = service.durationMinutes;

  for (const w of windows) {
    const windowStart = combine(day, w.startTime);
    const windowEnd = combine(day, w.endTime);

    // Snap the scan cursor to the granularity grid, aligned to the window
    // start. A stylist opening at 09:00 with a 15-min grid gives candidate
    // starts at 09:00, 09:15, 09:30, ...
    let cursor = new Date(windowStart);

    while (addMinutes(cursor, duration) <= windowEnd) {
      const slotStart = cursor;
      const slotEnd = addMinutes(slotStart, duration);

      // Skip candidates that are already in the past.
      if (slotEnd <= now) {
        cursor = addMinutes(cursor, SLOT_GRANULARITY_MINUTES);
        continue;
      }

      const clash = bookings.some((b) =>
        overlaps(slotStart, slotEnd, b.startTime, b.endTime),
      );

      if (!clash) {
        const label = `${pad(slotStart.getHours())}:${pad(slotStart.getMinutes())}`;
        slots.push({
          startISO: slotStart.toISOString(),
          endISO: slotEnd.toISOString(),
          label,
        });
      }

      cursor = addMinutes(cursor, SLOT_GRANULARITY_MINUTES);
    }
  }

  return slots;
}

function pad(n: number): string {
  return n.toString().padStart(2, "0");
}

/**
 * Server-side re-check used at booking creation to defend against a stale
 * client picker: verifies the exact requested window is still free. Returns
 * true if the slot is bookable.
 */
export async function isSlotStillFree(
  stylistId: string,
  startTime: Date,
  endTime: Date,
): Promise<boolean> {
  const clash = await db.booking.findFirst({
    where: {
      stylistId,
      status: { in: ["PENDING", "CONFIRMED", "COMPLETED"] },
      startTime: { lt: endTime },
      endTime: { gt: startTime },
    },
    select: { id: true },
  });
  return !clash;
}
