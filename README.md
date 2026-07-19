# Haircon

A web-based hairstyling booking system built for a Nigerian salon context.

Final-year ND2 project. The two ideas being defended are:

1. **Duration-aware, skill-matched scheduling.** Services have real
   durations — a beard trim is 20 minutes, knotless braids are 4 hours.
   The booking engine derives available time slots from the stylist's
   working hours, existing bookings, and the picked service's duration.
   No fixed 30-minute grid. On top of that, only stylists tagged for the
   selected service are offered.
2. **No-show risk flagging with deposit enforcement.** New customers,
   high-value services, and customers with prior no-shows are required to
   pay a Paystack deposit before their booking is confirmed.

Everything else in the codebase exists to make those two ideas usable.

## Stack

- **Next.js 14** (App Router) + TypeScript
- **Neon** (serverless Postgres)
- **Prisma** ORM
- **Auth.js (NextAuth)** with the **Credentials provider only** — passwords are
  hashed with bcrypt and stored in our own `User` table. Sessions use the JWT
  strategy so role travels in the token and can be read at the edge in
  middleware.
- **Paystack** for deposits (added in Phase 3)
- **Resend** for email (added in Phase 5)
- **Tailwind CSS**

### Why not Clerk / Auth0 / Google OAuth?

This is a viva-defended student project. The supervisor needs to see that the
student understands password storage, session issuance, and route protection —
so authentication is hand-rolled on top of Auth.js Credentials with bcrypt.
Nothing about payments, notifications, or scheduling is a black box either.

## Getting started

1. **Prereqs:** Node 18+ and a Neon Postgres project.
2. **Install deps:**
   ```bash
   npm install
   ```
3. **Environment:** copy the template and fill it in.
   ```bash
   cp .env.example .env
   # then edit .env
   ```
   Generate a `NEXTAUTH_SECRET`:
   ```bash
   openssl rand -base64 32
   ```
4. **Database:**
   ```bash
   npm run prisma:migrate -- --name init
   npm run db:seed
   ```
   The scripts use `dotenv-cli` under the hood so they respect `.env.local`
   (Next.js convention) as well as plain `.env`. Don't run `npx prisma …`
   directly — the CLI only reads `.env` by default and your `DATABASE_URL`
   likely lives in `.env.local`.
5. **Run:**
   ```bash
   npm run dev
   ```
   Open http://localhost:3000.

### Demo logins (after seeding)

| Role     | Email                 | Password      | Notes                       |
| -------- | --------------------- | ------------- | --------------------------- |
| Admin    | admin@haircon.test    | password123   |                             |
| Stylist  | ada@haircon.test      | password123   | Braids + blowouts           |
| Stylist  | tolu@haircon.test     | password123   | Fades + trims               |
| Stylist  | nneka@haircon.test    | password123   | Color + retouch             |
| Customer | chidi@haircon.test    | password123   | Clean history               |
| Customer | fatima@haircon.test   | password123   | `noShowCount=1` — triggers deposit rule |

## Project layout

```
prisma/
  schema.prisma         # Data model
  seed.ts               # Demo dataset for viva
src/
  app/
    api/
      auth/[...nextauth]/route.ts   # NextAuth handler
      register/route.ts             # Public customer registration
    login/                          # Login page
    register/                       # Registration page
    services/                       # Public service catalogue
    stylists/                       # Public stylist directory
    layout.tsx, page.tsx            # Root layout + landing
  components/
    Header.tsx                      # Nav + auth-aware buttons
    AuthProvider.tsx                # Wraps children in <SessionProvider>
  lib/
    auth.ts                         # NextAuth options
    db.ts                           # Prisma client singleton
    validation.ts                   # Shared Zod schemas
  middleware.ts                     # Role-based route protection
  types/next-auth.d.ts              # Session/JWT module augmentation
```

## Roadmap (build phases)

Each phase is meant to be independently demoable.

- **Phase 1 — Foundation.** Next.js scaffold, Prisma+Neon, Auth.js with
  Credentials, seed script. *(this repo currently at Phase 1)*
- **Phase 2 — Booking.** Public browse, availability engine that respects
  service duration and working hours, customer booking creation.
- **Phase 3 — Risk + deposit.** Rule engine flags high-risk bookings;
  Paystack initialize/verify; a booking only becomes `CONFIRMED` after the
  deposit (if required) is paid.
- **Phase 4 — Dashboards.** Stylist calendar + complete/no-show controls
  (no-show increments the customer's `noShowCount`, which feeds the rule
  engine). Admin management of services, stylists, and all bookings.
- **Phase 5 — Notifications.** Email on create, confirm, cancel. No SMS.
- **Phase 6 — Polish.** Input validation everywhere, richer error states,
  viva-friendly comments and this README.

## Non-goals (deliberately)

- **No SMS / WhatsApp** in this version. Email is enough for the viva.
- **No fixed-length slots.** Availability is always derived from the
  service's real duration.
- **No third-party auth SaaS.** Explained above.

## Scripts

| Command                  | Purpose                                    |
| ------------------------ | ------------------------------------------ |
| `npm run dev`            | Start Next.js in dev mode                  |
| `npm run build`          | Generate Prisma client and build for prod  |
| `npm run start`          | Start the built app                        |
| `npm run lint`           | Run ESLint                                 |
| `npm run prisma:migrate` | Create/apply Prisma migrations             |
| `npm run prisma:studio`  | Open Prisma Studio                         |
| `npm run db:seed`        | Seed the database with demo data           |
| `npm run typecheck`      | TypeScript strict check                    |
