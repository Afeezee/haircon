// Seed script — creates a demo dataset rich enough to defend the risk/deposit
// logic live in a viva. Run with `npm run db:seed`.
//
// Highlights:
//  - Admin, 3 stylists, 2 customers (one with noShowCount=1 to trigger the
//    deposit rule).
//  - Services with wildly different durations (20 min trim ... 4-hour braids)
//    to prove the availability engine is duration-aware, not slot-binned.
//  - Stylists are only tagged for the services they can actually perform.

import { PrismaClient } from "@prisma/client";
import { hash } from "bcryptjs";

const db = new PrismaClient();

// Demo credentials — env overrides let the same seed run on Vercel with
// deployment-specific accounts. Fallbacks keep local dev friction-free.
function envOr(name: string, fallback: string): string {
  const v = process.env[name];
  return v && v.length > 0 ? v : fallback;
}
const ADMIN_EMAIL = envOr("DEMO_ADMIN_EMAIL", "admin@haircon.test");
const ADMIN_PASSWORD = envOr("DEMO_ADMIN_PASSWORD", "password123");
const STYLIST_EMAIL = envOr("DEMO_STYLIST_EMAIL", "ada@haircon.test");
const STYLIST_PASSWORD = envOr("DEMO_STYLIST_PASSWORD", "password123");
const STYLIST2_EMAIL = envOr("DEMO_STYLIST2_EMAIL", "tolu@haircon.test");
const STYLIST2_PASSWORD = envOr("DEMO_STYLIST2_PASSWORD", "password123");
const STYLIST3_EMAIL = envOr("DEMO_STYLIST3_EMAIL", "nneka@haircon.test");
const STYLIST3_PASSWORD = envOr("DEMO_STYLIST3_PASSWORD", "password123");
const CUSTOMER_EMAIL = envOr("DEMO_CUSTOMER_EMAIL", "chidi@haircon.test");
const CUSTOMER_PASSWORD = envOr("DEMO_CUSTOMER_PASSWORD", "password123");
const RISK_EMAIL = envOr("DEMO_RISK_CUSTOMER_EMAIL", "fatima@haircon.test");
const RISK_PASSWORD = envOr("DEMO_RISK_CUSTOMER_PASSWORD", "password123");

async function main() {
  // Wipe existing data in dependency order so re-running is safe.
  await db.booking.deleteMany();
  await db.stylistService.deleteMany();
  await db.workingHours.deleteMany();
  await db.stylistProfile.deleteMany();
  await db.service.deleteMany();
  await db.user.deleteMany();

  // Each demo account can have its own password via env vars. Hash them once
  // per unique password rather than once per user for efficiency.
  const [
    adminHash,
    stylistHash,
    stylist2Hash,
    stylist3Hash,
    customerHash,
    riskHash,
  ] = await Promise.all([
    hash(ADMIN_PASSWORD, 12),
    hash(STYLIST_PASSWORD, 12),
    hash(STYLIST2_PASSWORD, 12),
    hash(STYLIST3_PASSWORD, 12),
    hash(CUSTOMER_PASSWORD, 12),
    hash(RISK_PASSWORD, 12),
  ]);

  // ---------- Users ----------
  const admin = await db.user.create({
    data: {
      name: "Aisha Bello",
      email: ADMIN_EMAIL,
      passwordHash: adminHash,
      role: "ADMIN",
    },
  });

  const stylistAda = await db.user.create({
    data: {
      name: "Ada Nwosu",
      email: STYLIST_EMAIL,
      passwordHash: stylistHash,
      role: "STYLIST",
      stylistProfile: {
        create: {
          bio: "Braids and protective styles specialist. 8 years in.",
        },
      },
    },
    include: { stylistProfile: true },
  });

  const stylistTolu = await db.user.create({
    data: {
      name: "Tolu Adekunle",
      email: STYLIST2_EMAIL,
      passwordHash: stylist2Hash,
      role: "STYLIST",
      stylistProfile: {
        create: { bio: "Barbering, fades, and clean beard shape-ups." },
      },
    },
    include: { stylistProfile: true },
  });

  const stylistNneka = await db.user.create({
    data: {
      name: "Nneka Okafor",
      email: STYLIST3_EMAIL,
      passwordHash: stylist3Hash,
      role: "STYLIST",
      stylistProfile: {
        create: { bio: "Color, retouch, and blowout stylist." },
      },
    },
    include: { stylistProfile: true },
  });

  await db.user.create({
    data: {
      name: "Chidi Okoye",
      email: CUSTOMER_EMAIL,
      passwordHash: customerHash,
      role: "CUSTOMER",
    },
  });

  // This customer already has one no-show — future bookings should be flagged
  // requiresDeposit=true, which is the point of the academic contribution.
  await db.user.create({
    data: {
      name: "Fatima Yusuf",
      email: RISK_EMAIL,
      passwordHash: riskHash,
      role: "CUSTOMER",
      noShowCount: 1,
    },
  });

  // ---------- Services ----------
  const braids = await db.service.create({
    data: {
      name: "Knotless braids",
      description: "Medium length, natural parting.",
      durationMinutes: 240,
      price: 25000,
      imageUrl:
        "https://images.unsplash.com/photo-1519699047748-de8e457a634e?auto=format&fit=crop&w=1200&q=80",
    },
  });
  const fade = await db.service.create({
    data: {
      name: "Low fade",
      description: "Clean low fade with line-up.",
      durationMinutes: 45,
      price: 4000,
      imageUrl:
        "https://images.unsplash.com/photo-1622286342621-4bd786c2447c?auto=format&fit=crop&w=1200&q=80",
    },
  });
  const trim = await db.service.create({
    data: {
      name: "Beard trim",
      description: "Shape-up and hot towel finish.",
      durationMinutes: 20,
      price: 2000,
      imageUrl:
        "https://images.unsplash.com/photo-1621605815971-fbc98d665033?auto=format&fit=crop&w=1200&q=80",
    },
  });
  const blowout = await db.service.create({
    data: {
      name: "Wash and blowout",
      description: "Wash, condition, and silk blowout.",
      durationMinutes: 90,
      price: 8000,
      imageUrl:
        "https://images.unsplash.com/photo-1560066984-138dadb4c035?auto=format&fit=crop&w=1200&q=80",
    },
  });
  const color = await db.service.create({
    data: {
      name: "Full color",
      description: "Single-process color with gloss.",
      durationMinutes: 180,
      price: 30000,
      imageUrl:
        "https://images.unsplash.com/photo-1560869713-7d0a29430803?auto=format&fit=crop&w=1200&q=80",
    },
  });
  const retouch = await db.service.create({
    data: {
      name: "Root retouch",
      description: "Regrowth-only color touch-up.",
      durationMinutes: 60,
      price: 12000,
      imageUrl:
        "https://images.unsplash.com/photo-1522337360788-8b13dee7a37e?auto=format&fit=crop&w=1200&q=80",
    },
  });

  // ---------- Stylist ↔ Service tagging ----------
  // Only tag services a stylist can actually perform. The booking flow will
  // only offer these stylists to a customer picking the matching service.
  await db.stylistService.createMany({
    data: [
      { stylistId: stylistAda.stylistProfile!.id, serviceId: braids.id },
      { stylistId: stylistAda.stylistProfile!.id, serviceId: blowout.id },
      { stylistId: stylistTolu.stylistProfile!.id, serviceId: fade.id },
      { stylistId: stylistTolu.stylistProfile!.id, serviceId: trim.id },
      { stylistId: stylistNneka.stylistProfile!.id, serviceId: color.id },
      { stylistId: stylistNneka.stylistProfile!.id, serviceId: retouch.id },
      { stylistId: stylistNneka.stylistProfile!.id, serviceId: blowout.id },
    ],
  });

  // ---------- Working hours ----------
  // Mon–Sat 09:00–18:00 for everyone; Ada also works Sunday afternoon.
  const weekdays = [1, 2, 3, 4, 5, 6];
  const stylistIds = [
    stylistAda.stylistProfile!.id,
    stylistTolu.stylistProfile!.id,
    stylistNneka.stylistProfile!.id,
  ];
  for (const stylistId of stylistIds) {
    for (const dayOfWeek of weekdays) {
      await db.workingHours.create({
        data: { stylistId, dayOfWeek, startTime: "09:00", endTime: "18:00" },
      });
    }
  }
  await db.workingHours.create({
    data: {
      stylistId: stylistAda.stylistProfile!.id,
      dayOfWeek: 0,
      startTime: "13:00",
      endTime: "18:00",
    },
  });

  console.log("Seed complete.");
  console.log(`Admin login:    ${ADMIN_EMAIL} / ${ADMIN_PASSWORD}`);
  console.log(`Stylist Ada:    ${STYLIST_EMAIL} / ${STYLIST_PASSWORD}`);
  console.log(`Stylist Tolu:   ${STYLIST2_EMAIL} / ${STYLIST2_PASSWORD}`);
  console.log(`Stylist Nneka:  ${STYLIST3_EMAIL} / ${STYLIST3_PASSWORD}`);
  console.log(`Customer login: ${CUSTOMER_EMAIL} / ${CUSTOMER_PASSWORD}`);
  console.log(`Risk demo:      ${RISK_EMAIL} (noShowCount=1)`);
  void admin;
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await db.$disconnect();
  });
