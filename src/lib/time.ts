// Small time helpers used across booking + availability code.
//
// Design notes:
//  - Working hours are stored as "HH:mm" strings (see WorkingHours model) so
//    they combine cleanly with any concrete date without timezone drift.
//  - All computation is done in local time. Neon returns DateTimes in UTC;
//    Prisma serialises them as JS Date objects, and JS Date arithmetic is in
//    local time by default — which is what we want here because the salon
//    lives in one timezone (WAT/Africa/Lagos, no DST).
//  - Slot granularity is a UX knob only. The engine subtracts real
//    variable-length bookings from the day; the grid just decides how tightly
//    we scan for start times inside the free space.

export const SLOT_GRANULARITY_MINUTES = 15;

/** Parse "09:30" into { h: 9, m: 30 }. */
export function parseHm(hm: string): { h: number; m: number } {
  const [h, m] = hm.split(":").map((x) => Number.parseInt(x, 10));
  return { h, m };
}

/** Combine a calendar date with an "HH:mm" time string. Local time. */
export function combine(date: Date, hm: string): Date {
  const { h, m } = parseHm(hm);
  const out = new Date(date);
  out.setHours(h, m, 0, 0);
  return out;
}

/** Add minutes without mutating. */
export function addMinutes(d: Date, minutes: number): Date {
  return new Date(d.getTime() + minutes * 60_000);
}

/** Returns true if [a1, a2) and [b1, b2) share any interior time. */
export function overlaps(a1: Date, a2: Date, b1: Date, b2: Date): boolean {
  return a1 < b2 && b1 < a2;
}

/** Format a Date as "HH:mm" in local time. */
export function fmtHm(d: Date): string {
  const h = d.getHours().toString().padStart(2, "0");
  const m = d.getMinutes().toString().padStart(2, "0");
  return `${h}:${m}`;
}

/** Zero out to start-of-day in local time. */
export function startOfDay(d: Date): Date {
  const out = new Date(d);
  out.setHours(0, 0, 0, 0);
  return out;
}

/** Return the day-of-week for a Date in local time (0 = Sun, 6 = Sat). */
export function dayOfWeek(d: Date): number {
  return d.getDay();
}

/** Parse a "YYYY-MM-DD" (as sent by <input type="date">) as a local date. */
export function parseYmd(ymd: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(ymd);
  if (!m) return null;
  const [_, y, mo, d] = m;
  const out = new Date(
    Number.parseInt(y, 10),
    Number.parseInt(mo, 10) - 1,
    Number.parseInt(d, 10),
    0,
    0,
    0,
    0,
  );
  return Number.isNaN(out.getTime()) ? null : out;
}
