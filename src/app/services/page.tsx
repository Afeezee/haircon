import Link from "next/link";
import { db } from "@/lib/db";

// Server component — pulls services with their assigned stylists.
export default async function ServicesPage() {
  const services = await db.service.findMany({
    orderBy: { name: "asc" },
    include: {
      stylists: {
        include: {
          stylist: { include: { user: { select: { name: true } } } },
        },
      },
    },
  });

  return (
    <div className="pb-16">
      <div className="text-center">
        <h1 className="text-4xl font-bold sm:text-5xl">Our styles</h1>
        <p className="mx-auto mt-3 max-w-xl text-brand-800">
          Tap any style to see the stylists who do it and when they&apos;re
          free.
        </p>
      </div>

      <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {services.map((s) => (
          <li
            key={s.id}
            className="group overflow-hidden rounded-2xl bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl"
          >
            <div className="relative aspect-[4/3] overflow-hidden bg-brand-100">
              {s.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={s.imageUrl}
                  alt={s.name}
                  className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                  loading="lazy"
                />
              ) : (
                <div className="flex h-full w-full items-center justify-center text-5xl text-brand-300">
                  ✂
                </div>
              )}
              <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 to-transparent" />
              <div className="absolute inset-x-4 bottom-3 flex items-end justify-between text-white drop-shadow">
                <div>
                  <div className="text-xl font-semibold">{s.name}</div>
                  <div className="text-xs opacity-90">
                    {s.durationMinutes} min
                  </div>
                </div>
                <div className="rounded-full bg-white/95 px-2.5 py-1 text-sm font-bold text-brand-800">
                  ₦{s.price.toString()}
                </div>
              </div>
            </div>

            <div className="p-5">
              {s.description && (
                <p className="text-sm text-brand-800">{s.description}</p>
              )}
              <div className="mt-3 text-xs text-brand-700">
                {s.stylists.length === 0
                  ? "No stylist assigned yet"
                  : `With ${s.stylists
                      .map((ss) => ss.stylist.user.name)
                      .join(", ")}`}
              </div>
              <Link
                href={`/book/${s.id}`}
                className="mt-4 inline-flex w-full items-center justify-center rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-brand-700"
              >
                Book this
              </Link>
            </div>
          </li>
        ))}
        {services.length === 0 && (
          <li className="rounded-xl bg-white p-5 text-sm text-brand-800 shadow-sm">
            No services yet. Run <code>npm run db:seed</code>.
          </li>
        )}
      </ul>
    </div>
  );
}
