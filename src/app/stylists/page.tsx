import { db } from "@/lib/db";

export default async function StylistsPage() {
  const stylists = await db.stylistProfile.findMany({
    include: {
      user: { select: { name: true } },
      services: { include: { service: { select: { name: true } } } },
    },
  });

  return (
    <div>
      <h1 className="text-3xl font-bold">Our stylists</h1>
      <ul className="mt-8 grid gap-4 md:grid-cols-2">
        {stylists.map((s) => (
          <li key={s.id} className="rounded-xl bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold">{s.user.name}</h2>
            {s.bio && <p className="mt-1 text-sm text-brand-800">{s.bio}</p>}
            <div className="mt-3 text-xs text-brand-700">
              Does:{" "}
              {s.services.length === 0
                ? "—"
                : s.services.map((x) => x.service.name).join(", ")}
            </div>
          </li>
        ))}
        {stylists.length === 0 && (
          <li className="rounded-xl bg-white p-5 text-sm text-brand-800 shadow-sm">
            No stylists yet. Run <code>npm run db:seed</code>.
          </li>
        )}
      </ul>
    </div>
  );
}
