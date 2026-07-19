"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { BookingStatus } from "@prisma/client";

const TERMINAL: BookingStatus[] = ["COMPLETED", "CANCELLED", "NO_SHOW"];

export function BookingActionRow({
  bookingId,
  status,
}: {
  bookingId: string;
  status: BookingStatus;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<null | "COMPLETED" | "NO_SHOW">(null);
  const [error, setError] = useState<string | null>(null);

  if (TERMINAL.includes(status)) return null;

  async function markAs(newStatus: "COMPLETED" | "NO_SHOW") {
    if (
      newStatus === "NO_SHOW" &&
      !window.confirm(
        "Mark this as a no-show? The customer's risk score will go up.",
      )
    )
      return;
    setBusy(newStatus);
    setError(null);
    const res = await fetch(`/api/bookings/${bookingId}/status`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: newStatus }),
    });
    setBusy(null);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not update");
      return;
    }
    router.refresh();
  }

  return (
    <div className="mt-3 flex flex-wrap gap-2">
      <button
        onClick={() => markAs("COMPLETED")}
        disabled={busy !== null}
        className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-60"
      >
        {busy === "COMPLETED" ? "Saving…" : "Mark completed"}
      </button>
      <button
        onClick={() => markAs("NO_SHOW")}
        disabled={busy !== null}
        className="rounded-md border border-red-300 px-3 py-1.5 text-sm font-semibold text-red-700 hover:bg-red-50 disabled:opacity-60"
      >
        {busy === "NO_SHOW" ? "Saving…" : "Mark no-show"}
      </button>
      {error && <span className="text-xs text-red-700">{error}</span>}
    </div>
  );
}
