// Shared admin-side aggregates. Kept in one file so the same numbers appear
// on the overview, income, and analytics pages — no risk of drift.

import { db } from "@/lib/db";
import type { Booking, BookingStatus } from "@prisma/client";

export function money(n: number | bigint | string): string {
  const v = typeof n === "number" ? n : Number(n);
  return `₦${v.toLocaleString("en-NG", { maximumFractionDigits: 0 })}`;
}

export function startOfMonth(d: Date = new Date()): Date {
  const x = new Date(d);
  x.setDate(1);
  x.setHours(0, 0, 0, 0);
  return x;
}
export function startOfDay(d: Date = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

/** Revenue = sum of service.price for CONFIRMED + COMPLETED bookings. */
export async function revenue(range: { from?: Date; to?: Date } = {}) {
  const rows = await db.booking.findMany({
    where: {
      status: { in: ["CONFIRMED", "COMPLETED"] },
      startTime: {
        ...(range.from ? { gte: range.from } : {}),
        ...(range.to ? { lt: range.to } : {}),
      },
    },
    select: { service: { select: { price: true } } },
  });
  return rows.reduce((s, r) => s + Number(r.service.price), 0);
}

/** Deposits collected — actual cash in from Paystack. */
export async function depositsCollected(range: { from?: Date; to?: Date } = {}) {
  const rows = await db.booking.findMany({
    where: {
      depositPaid: true,
      startTime: {
        ...(range.from ? { gte: range.from } : {}),
        ...(range.to ? { lt: range.to } : {}),
      },
    },
    select: { depositAmount: true },
  });
  return rows.reduce((s, r) => s + Number(r.depositAmount ?? 0), 0);
}

/**
 * No-show rate = NO_SHOW / (NO_SHOW + COMPLETED).
 * Excludes still-pending bookings — a booking that hasn't happened yet
 * is not a signal about attendance.
 */
export async function noShowRate() {
  const [noShow, completed] = await Promise.all([
    db.booking.count({ where: { status: "NO_SHOW" } }),
    db.booking.count({ where: { status: "COMPLETED" } }),
  ]);
  const denom = noShow + completed;
  return { rate: denom === 0 ? 0 : noShow / denom, noShow, completed };
}

/** How often required deposits are actually paid. */
export async function depositConversion() {
  const [required, paid] = await Promise.all([
    db.booking.count({ where: { requiresDeposit: true } }),
    db.booking.count({ where: { requiresDeposit: true, depositPaid: true } }),
  ]);
  return { rate: required === 0 ? 0 : paid / required, required, paid };
}

/** Bookings per day for the last `days` days (oldest first). */
export async function bookingsPerDay(days = 14) {
  const from = startOfDay();
  from.setDate(from.getDate() - (days - 1));
  const rows = await db.booking.findMany({
    where: { createdAt: { gte: from } },
    select: { createdAt: true },
  });
  const buckets = new Map<string, number>();
  for (let i = 0; i < days; i++) {
    const d = new Date(from);
    d.setDate(from.getDate() + i);
    buckets.set(keyOf(d), 0);
  }
  for (const r of rows) {
    const k = keyOf(r.createdAt);
    buckets.set(k, (buckets.get(k) ?? 0) + 1);
  }
  return Array.from(buckets.entries()).map(([k, v]) => ({
    label: k.slice(5), // MM-DD
    value: v,
  }));
}
function keyOf(d: Date): string {
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Group bookings by status. */
export function groupByStatus(bookings: Booking[]) {
  const out: Record<BookingStatus, number> = {
    PENDING: 0,
    CONFIRMED: 0,
    COMPLETED: 0,
    CANCELLED: 0,
    NO_SHOW: 0,
  };
  for (const b of bookings) out[b.status]++;
  return out;
}
