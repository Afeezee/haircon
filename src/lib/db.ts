// Prisma client singleton.
// Next.js hot-reloads modules in dev, which would otherwise spin up a new
// PrismaClient (and a new connection pool) on every reload. We cache one
// on globalThis to avoid exhausting Neon connections.

import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma: PrismaClient | undefined;
};

export const db =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") globalForPrisma.prisma = db;
