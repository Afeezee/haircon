// -----------------------------------------------------------------------------
// No-show risk rule — the second academic contribution.
//
// A booking `requiresDeposit` if ANY of:
//   (a) the customer has a prior no-show   (User.noShowCount > 0)
//   (b) the service price >= DEPOSIT_THRESHOLD_NGN   (env-tuneable)
//   (c) the customer has never completed a booking before  ("new customer")
//
// When required, the deposit is DEPOSIT_PERCENTAGE of the service price
// (default 30%). We freeze both the decision and the amount onto the Booking
// row so a later env-tune doesn't retroactively invalidate old records.
// -----------------------------------------------------------------------------

import { db } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export interface RiskInput {
  customerId: string;
  servicePrice: Prisma.Decimal | number;
}

export interface RiskDecision {
  requiresDeposit: boolean;
  depositAmount: number; // NGN, integer naira
  reasons: string[]; // human-readable; useful for the customer + viva
}

function envNumber(name: string, fallback: number): number {
  const raw = process.env[name];
  if (!raw) return fallback;
  const n = Number.parseFloat(raw);
  return Number.isFinite(n) ? n : fallback;
}

export async function evaluateRisk({
  customerId,
  servicePrice,
}: RiskInput): Promise<RiskDecision> {
  const threshold = envNumber("DEPOSIT_THRESHOLD_NGN", 15000);
  const pct = envNumber("DEPOSIT_PERCENTAGE", 30);

  const priceNumber =
    typeof servicePrice === "number" ? servicePrice : Number(servicePrice);

  const customer = await db.user.findUnique({
    where: { id: customerId },
    select: {
      noShowCount: true,
      bookings: {
        where: { status: "COMPLETED" },
        select: { id: true },
        take: 1,
      },
    },
  });
  if (!customer) {
    return {
      requiresDeposit: true,
      depositAmount: Math.round((priceNumber * pct) / 100),
      reasons: ["Customer record not found — deposit required as a precaution."],
    };
  }

  const reasons: string[] = [];

  if (customer.noShowCount > 0) {
    reasons.push(
      `You have ${customer.noShowCount} previous no-show on record.`,
    );
  }
  if (priceNumber >= threshold) {
    reasons.push(
      `This service costs ₦${priceNumber.toLocaleString()} (deposit threshold is ₦${threshold.toLocaleString()}).`,
    );
  }
  if (customer.bookings.length === 0) {
    reasons.push("This is your first booking with us.");
  }

  const requiresDeposit = reasons.length > 0;
  const depositAmount = requiresDeposit
    ? Math.round((priceNumber * pct) / 100)
    : 0;

  return { requiresDeposit, depositAmount, reasons };
}
