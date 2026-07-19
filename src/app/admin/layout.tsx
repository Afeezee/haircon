// Shared admin shell. Middleware already restricts /admin/* to ADMIN, so the
// sidebar can assume a valid admin session.

import Link from "next/link";
import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { AdminSidebar } from "./AdminSidebar";

export default async function AdminLayout({
  children,
}: {
  children: ReactNode;
}) {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id || session.user.role !== "ADMIN") {
    redirect("/login?callbackUrl=/admin");
  }
  return (
    <div className="-mx-4 -my-8 grid min-h-[calc(100vh-4rem)] gap-0 md:grid-cols-[240px_1fr]">
      <AdminSidebar />
      <section className="min-w-0 bg-brand-50 px-6 py-8 sm:px-10">
        <div className="mx-auto max-w-6xl">{children}</div>
      </section>
    </div>
  );
}

// Note: this file exports AdminLayout as the default; the sidebar and any
// admin-specific pieces live in dedicated files so they can be client
// components when they need to be (usePathname for active-link styling).
