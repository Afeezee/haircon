// Stylist dashboard — upcoming + recent bookings for the logged-in stylist,
// with buttons to mark complete or no-show. Route is gated by middleware.

import { redirect } from "next/navigation";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { StatusBadge } from "@/components/StatusBadge";
import { BookingActionRow } from "./BookingActionRow";

export default async function StylistDashboardPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/stylist");
  if (session.user.role !== "STYLIST" && session.user.role !== "ADMIN") {
    redirect("/");
  }

  const profile = await db.stylistProfile.findUnique({
    where: { userId: session.user.id },
  });
  if (!profile) {
    return (
      <div className="mx-auto max-w-lg rounded-xl bg-white p-6 shadow-sm">
        <h1 className="text-xl font-semibold">No stylist profile</h1>
        <p className="mt-2 text-sm text-brand-800">
          Ask an admin to create your stylist profile.
        </p>
      </div>
    );
  }

  const now = new Date();
  const upcoming = await db.booking.findMany({
    where: { stylistId: profile.id, endTime: { gt: now } },
    orderBy: { startTime: "asc" },
    include: {
      customer: { select: { name: true, noShowCount: true } },
      service: { select: { name: true, durationMinutes: true } },
    },
  });
  const recent = await db.booking.findMany({
    where: { stylistId: profile.id, endTime: { lte: now } },
    orderBy: { startTime: "desc" },
    take: 10,
    include: {
      customer: { select: { name: true, noShowCount: true } },
      service: { select: { name: true, durationMinutes: true } },
    },
  });

  return (
    <div>
      <h1 className="text-3xl font-bold">Your calendar</h1>
      <p className="mt-2 text-brand-800">
        Mark each appointment as completed once done, or as a no-show if the
        customer never arrived. No-shows increment the customer&apos;s risk
        score and require them to pay a deposit next time.
      </p>

      <Section title="Upcoming">
        {upcoming.length === 0 ? (
          <Empty text="No upcoming bookings." />
        ) : (
          <ul className="space-y-2">
            {upcoming.map((b) => (
              <li key={b.id} className="rounded-xl bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold">
                      {b.service.name} — {b.customer.name}
                    </div>
                    <div className="text-sm text-brand-800">
                      {b.startTime.toLocaleString()} · {b.service.durationMinutes} min
                    </div>
                    {b.customer.noShowCount > 0 && (
                      <div className="mt-1 text-xs text-red-700">
                        ⚠ Customer has {b.customer.noShowCount} prior no-show(s).
                      </div>
                    )}
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <BookingActionRow bookingId={b.id} status={b.status} />
              </li>
            ))}
          </ul>
        )}
      </Section>

      <Section title="Recent">
        {recent.length === 0 ? (
          <Empty text="No past bookings yet." />
        ) : (
          <ul className="space-y-2">
            {recent.map((b) => (
              <li key={b.id} className="rounded-xl bg-white p-4 shadow-sm">
                <div className="flex items-start justify-between gap-4">
                  <div>
                    <div className="font-semibold">
                      {b.service.name} — {b.customer.name}
                    </div>
                    <div className="text-sm text-brand-800">
                      {b.startTime.toLocaleString()}
                    </div>
                  </div>
                  <StatusBadge status={b.status} />
                </div>
                <BookingActionRow bookingId={b.id} status={b.status} />
              </li>
            ))}
          </ul>
        )}
      </Section>
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <div className="mt-3">{children}</div>
    </section>
  );
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-xl bg-white p-4 text-sm text-brand-700 shadow-sm">
      {text}
    </div>
  );
}
