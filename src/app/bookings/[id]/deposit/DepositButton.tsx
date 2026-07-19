"use client";

import { useState } from "react";

export function DepositButton({ bookingId }: { bookingId: string }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onClick() {
    setBusy(true);
    setError(null);
    const res = await fetch("/api/paystack/initialize", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ bookingId }),
    });
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not start payment");
      setBusy(false);
      return;
    }
    const data = (await res.json()) as { authorization_url: string };
    window.location.href = data.authorization_url;
  }

  return (
    <div className="mt-5">
      <button
        onClick={onClick}
        disabled={busy}
        className="w-full rounded-lg bg-brand-600 py-3 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {busy ? "Redirecting to Paystack…" : "Pay deposit with Paystack"}
      </button>
      {error && (
        <p className="mt-2 text-sm text-red-700">{error}</p>
      )}
    </div>
  );
}
