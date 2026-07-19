import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import { db } from "@/lib/db";
import { ServiceForm } from "./ServiceForm";
import { DeleteServiceButton } from "./DeleteServiceButton";

export default async function AdminServicesPage() {
  const session = await getServerSession(authOptions);
  if (!session?.user?.id) redirect("/login?callbackUrl=/admin/services");

  const services = await db.service.findMany({ orderBy: { name: "asc" } });

  return (
    <div className="grid gap-8 md:grid-cols-3">
      <div className="md:col-span-2">
        <h1 className="text-3xl font-bold">Services</h1>
        <ul className="mt-6 space-y-2">
          {services.map((s) => (
            <li key={s.id} className="rounded-xl bg-white p-4 shadow-sm">
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg bg-brand-100">
                    {s.imageUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img
                        src={s.imageUrl}
                        alt={s.name}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-2xl text-brand-300">
                        ✂
                      </div>
                    )}
                  </div>
                  <div>
                    <div className="font-semibold">{s.name}</div>
                    <div className="text-xs text-brand-700">
                      {s.durationMinutes} min · ₦{s.price.toString()}
                    </div>
                    {s.description && (
                      <p className="mt-1 text-sm text-brand-800">
                        {s.description}
                      </p>
                    )}
                  </div>
                </div>
                <DeleteServiceButton serviceId={s.id} />
              </div>
            </li>
          ))}
        </ul>
      </div>
      <div>
        <h2 className="text-lg font-semibold">Add a service</h2>
        <div className="mt-3 rounded-xl bg-white p-4 shadow-sm">
          <ServiceForm />
        </div>
        <p className="mt-3 text-xs text-brand-700">
          Tip: paste a public image URL (Unsplash, Cloudinary, etc.) — it will
          be shown on the service card and booking page.
        </p>
      </div>
    </div>
  );
}
