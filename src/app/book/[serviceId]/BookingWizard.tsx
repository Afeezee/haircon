"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";

interface Slot {
  startISO: string;
  endISO: string;
  label: string;
}

interface Props {
  serviceId: string;
  stylists: { id: string; name: string }[];
}

function todayYmd(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, "0");
  const day = d.getDate().toString().padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function BookingWizard({ serviceId, stylists }: Props) {
  const router = useRouter();
  const { data: session, status } = useSession();
  const [stylistId, setStylistId] = useState<string>(stylists[0]?.id ?? "");
  const [date, setDate] = useState<string>(todayYmd());
  const [slots, setSlots] = useState<Slot[]>([]);
  const [slot, setSlot] = useState<Slot | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const canQuery = useMemo(
    () => Boolean(stylistId && date),
    [stylistId, date],
  );

  useEffect(() => {
    if (!canQuery) return;
    let ignore = false;
    setLoading(true);
    setError(null);
    setSlot(null);
    fetch(
      `/api/availability?stylistId=${encodeURIComponent(
        stylistId,
      )}&serviceId=${encodeURIComponent(serviceId)}&date=${encodeURIComponent(date)}`,
    )
      .then((r) => r.json())
      .then((data) => {
        if (ignore) return;
        setSlots(data.slots ?? []);
      })
      .catch(() => {
        if (!ignore) setError("Could not load available times");
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });
    return () => {
      ignore = true;
    };
  }, [canQuery, stylistId, serviceId, date]);

  async function confirm() {
    if (!slot) return;
    if (status !== "authenticated") {
      // Send unauth users to log in, then back here.
      const next = encodeURIComponent(window.location.pathname);
      router.push(`/login?callbackUrl=${next}`);
      return;
    }
    setSubmitting(true);
    setError(null);
    const res = await fetch("/api/bookings", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        stylistId,
        serviceId,
        date,
        startTime: slot.label,
      }),
    });
    setSubmitting(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not create booking");
      return;
    }
    const data = await res.json();
    if (data.booking.requiresDeposit) {
      // Deposit-gated bookings redirect to the Paystack init route.
      router.push(`/bookings/${data.booking.id}/deposit`);
    } else {
      router.push(`/bookings/${data.booking.id}?confirmed=1`);
    }
    router.refresh();
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl bg-white p-5 shadow-sm">
        <label className="block">
          <span className="text-sm font-medium">Stylist</span>
          <select
            value={stylistId}
            onChange={(e) => setStylistId(e.target.value)}
            className="mt-1 w-full rounded-md border border-brand-200 bg-white px-3 py-2 focus:border-brand-500 focus:outline-none"
          >
            {stylists.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <span className="mt-1 block text-xs text-brand-700">
            Only stylists tagged for this service are shown.
          </span>
        </label>

        <label className="mt-4 block">
          <span className="text-sm font-medium">Date</span>
          <input
            type="date"
            value={date}
            min={todayYmd()}
            onChange={(e) => setDate(e.target.value)}
            className="mt-1 w-full rounded-md border border-brand-200 bg-white px-3 py-2 focus:border-brand-500 focus:outline-none"
          />
        </label>
      </div>

      <div className="rounded-xl bg-white p-5 shadow-sm">
        <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700">
          Available start times
        </h2>
        {loading ? (
          <p className="mt-4 text-sm text-brand-700">Checking…</p>
        ) : slots.length === 0 ? (
          <p className="mt-4 text-sm text-brand-700">
            No slots on this date. Try another day.
          </p>
        ) : (
          <div className="mt-3 flex flex-wrap gap-2">
            {slots.map((s) => (
              <button
                type="button"
                key={s.startISO}
                onClick={() => setSlot(s)}
                className={`rounded-md border px-3 py-1.5 text-sm ${
                  slot?.startISO === s.startISO
                    ? "border-brand-600 bg-brand-600 text-white"
                    : "border-brand-200 bg-white hover:bg-brand-100"
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {error && (
        <div className="rounded-md border border-red-300 bg-red-50 p-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <button
        type="button"
        disabled={!slot || submitting}
        onClick={confirm}
        className="w-full rounded-lg bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {submitting
          ? "Booking…"
          : slot
            ? `Confirm booking at ${slot.label}`
            : "Pick a start time"}
      </button>

      {status !== "authenticated" && (
        <p className="text-center text-xs text-brand-700">
          You&apos;ll need to sign in before we can save this booking.
        </p>
      )}
    </div>
  );
}
