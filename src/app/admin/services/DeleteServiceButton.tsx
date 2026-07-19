"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeleteServiceButton({ serviceId }: { serviceId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onClick() {
    if (
      !window.confirm(
        "Delete this service? Existing bookings for it are preserved.",
      )
    )
      return;
    setBusy(true);
    const res = await fetch(`/api/admin/services/${serviceId}`, {
      method: "DELETE",
    });
    setBusy(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      window.alert(data.error ?? "Delete failed");
      return;
    }
    router.refresh();
  }

  return (
    <button
      onClick={onClick}
      disabled={busy}
      className="text-xs text-red-700 underline"
    >
      {busy ? "…" : "Delete"}
    </button>
  );
}
