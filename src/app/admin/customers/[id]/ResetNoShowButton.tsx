"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ResetNoShowButton({ customerId }: { customerId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onClick() {
    if (
      !window.confirm(
        "Reset this customer's no-show count to zero? They'll no longer be required to pay a deposit.",
      )
    )
      return;
    setBusy(true);
    const res = await fetch(`/api/admin/customers/${customerId}/reset-noshow`, {
      method: "POST",
    });
    setBusy(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      window.alert(data.error ?? "Could not reset");
      return;
    }
    router.refresh();
  }

  return (
    <button
      onClick={onClick}
      disabled={busy}
      className="flex-shrink-0 rounded-md border border-amber-400 bg-white px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-60"
    >
      {busy ? "Resetting…" : "Reset no-show count"}
    </button>
  );
}
