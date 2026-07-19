import Link from "next/link";
import { db } from "@/lib/db";
import { money } from "@/lib/metrics";
import { NewStylistForm } from "./NewStylistForm";

export default async function AdminStylistsPage() {
  const stylists = await db.stylistProfile.findMany({
    include: {
      user: { select: { name: true, email: true } },
      services: { include: { service: { select: { id: true, name: true } } } },
      workingHours: true,
      _count: { select: { bookings: true } },
      bookings: {
        select: {
          status: true,
          service: { select: { price: true } },
        },
      },
    },
    orderBy: { user: { name: "asc" } },
  });

  return (
    <div className="space-y-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold">Staff</h1>
          <p className="text-sm text-brand-800">
            {stylists.length} on the roster.
          </p>
        </div>
      </header>

      <section className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {stylists.map((s) => {
          const completed = s.bookings.filter((b) => b.status === "COMPLETED");
          const revenue = s.bookings
            .filter((b) => b.status === "CONFIRMED" || b.status === "COMPLETED")
            .reduce((x, b) => x + Number(b.service.price), 0);
          const noShows = s.bookings.filter(
            (b) => b.status === "NO_SHOW",
          ).length;
          const noShowRate =
            completed.length + noShows === 0
              ? 0
              : noShows / (completed.length + noShows);
          return (
            <div
              key={s.id}
              className="rounded-2xl bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <Link
                    href={`/admin/stylists/${s.id}`}
                    className="font-semibold hover:underline"
                  >
                    {s.user.name}
                  </Link>
                  <div className="truncate text-xs text-brand-700">
                    {s.user.email}
                  </div>
                </div>
                <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide text-brand-700">
                  Stylist
                </span>
              </div>

              <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                <Mini n={s._count.bookings} label="Bookings" />
                <Mini n={money(revenue)} label="Revenue" />
                <Mini
                  n={`${Math.round(noShowRate * 100)}%`}
                  label="No-show"
                  tone={noShowRate > 0.1 ? "red" : "green"}
                />
              </div>

              <div className="mt-4 text-xs text-brand-700">
                <div>Services: {s.services.length}</div>
                <div>Working days: {s.workingHours.length}</div>
              </div>

              <Link
                href={`/admin/stylists/${s.id}`}
                className="mt-4 inline-block text-sm font-semibold text-brand-700 hover:underline"
              >
                Manage →
              </Link>
            </div>
          );
        })}
      </section>

      <section className="max-w-md">
        <h2 className="text-lg font-semibold">Add a stylist</h2>
        <div className="mt-3 rounded-2xl bg-white p-4 shadow-sm">
          <NewStylistForm />
        </div>
      </section>
    </div>
  );
}

function Mini({
  n,
  label,
  tone,
}: {
  n: string | number;
  label: string;
  tone?: "red" | "green";
}) {
  const cls =
    tone === "red"
      ? "text-red-700"
      : tone === "green"
        ? "text-emerald-700"
        : "text-brand-900";
  return (
    <div>
      <div className={`text-base font-bold ${cls}`}>{n}</div>
      <div className="text-[10px] uppercase tracking-wide text-brand-700">
        {label}
      </div>
    </div>
  );
}
