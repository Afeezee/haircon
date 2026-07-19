// Single source of truth for the demo credentials.
// Reads from env vars so they can be overridden per-deployment (Vercel).
// Fallbacks exist so a fresh clone still works without any env setup.

export interface DemoAccount {
  label: string;
  role: "ADMIN" | "STYLIST" | "CUSTOMER";
  email: string;
  password: string;
  hint: string;
}

function envOr(name: string, fallback: string): string {
  const v = process.env[name];
  return v && v.length > 0 ? v : fallback;
}

export function demoAccounts(): DemoAccount[] {
  return [
    {
      label: "Admin",
      role: "ADMIN",
      email: envOr("DEMO_ADMIN_EMAIL", "admin@haircon.test"),
      password: envOr("DEMO_ADMIN_PASSWORD", "password123"),
      hint: "Manage services, stylists, and see every booking.",
    },
    {
      label: "Stylist — Ada (braids, blowouts)",
      role: "STYLIST",
      email: envOr("DEMO_STYLIST_EMAIL", "ada@haircon.test"),
      password: envOr("DEMO_STYLIST_PASSWORD", "password123"),
      hint: "See today's calendar, mark bookings complete or no-show.",
    },
    {
      label: "Stylist — Tolu (fades, beard trims)",
      role: "STYLIST",
      email: envOr("DEMO_STYLIST2_EMAIL", "tolu@haircon.test"),
      password: envOr("DEMO_STYLIST2_PASSWORD", "password123"),
      hint: "Barber-side calendar — shorter services, quicker turnover.",
    },
    {
      label: "Stylist — Nneka (colour, blowouts)",
      role: "STYLIST",
      email: envOr("DEMO_STYLIST3_EMAIL", "nneka@haircon.test"),
      password: envOr("DEMO_STYLIST3_PASSWORD", "password123"),
      hint: "Colour room — long services, higher deposits in play.",
    },
    {
      label: "Customer",
      role: "CUSTOMER",
      email: envOr("DEMO_CUSTOMER_EMAIL", "chidi@haircon.test"),
      password: envOr("DEMO_CUSTOMER_PASSWORD", "password123"),
      hint: "Book a small service — no deposit required.",
    },
    {
      label: "Customer with a no-show",
      role: "CUSTOMER",
      email: envOr("DEMO_RISK_CUSTOMER_EMAIL", "fatima@haircon.test"),
      password: envOr("DEMO_RISK_CUSTOMER_PASSWORD", "password123"),
      hint: "Book anything — deposit is required because of the prior no-show.",
    },
  ];
}
