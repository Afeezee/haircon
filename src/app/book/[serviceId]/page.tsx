// Booking wizard for a specific service. Server component fetches the
// service + eligible stylists, then hands off to a client component that
// runs the picker (date, stylist, slot).

import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { BookingWizard } from "./BookingWizard";

interface Params {
  params: { serviceId: string };
}

export default async function BookServicePage({ params }: Params) {
  const service = await db.service.findUnique({
    where: { id: params.serviceId },
    include: {
      stylists: {
        include: {
          stylist: {
            include: { user: { select: { id: true, name: true } } },
          },
        },
      },
    },
  });
  if (!service) notFound();

  const stylists = service.stylists.map((ss) => ({
    id: ss.stylist.id,
    name: ss.stylist.user.name,
  }));

  return (
    <div className="mx-auto max-w-2xl">
      {service.imageUrl && (
        <div className="relative mb-6 h-56 overflow-hidden rounded-2xl shadow-sm sm:h-72">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={service.imageUrl}
            alt={service.name}
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-t from-black/60 to-transparent" />
          <div className="absolute inset-x-6 bottom-4 text-white drop-shadow">
            <div className="text-2xl font-bold">{service.name}</div>
            <div className="text-sm opacity-90">
              {service.durationMinutes} min · ₦{service.price.toString()}
            </div>
          </div>
        </div>
      )}
      {!service.imageUrl && (
        <>
          <h1 className="text-3xl font-bold">Book: {service.name}</h1>
          <p className="mt-1 text-brand-800">
            {service.durationMinutes} minutes · ₦{service.price.toString()}
          </p>
        </>
      )}
      {service.description && (
        <p className="mt-2 text-sm text-brand-700">{service.description}</p>
      )}

      <div className="mt-6">
        {stylists.length === 0 ? (
          <div className="rounded-lg border border-brand-200 bg-white p-4 text-sm text-brand-800">
            No stylist is currently tagged to perform this service. Ask an
            admin to assign one.
          </div>
        ) : (
          <BookingWizard
            serviceId={service.id}
            stylists={stylists}
          />
        )}
      </div>
    </div>
  );
}
