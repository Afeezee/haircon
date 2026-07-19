"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function DeleteHoursButton({ hoursId }: { hoursId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  async function onClick() {
    if (!window.confirm("Remove this working-hours window?")) return;
    setBusy(true);
    await fetch(`/api/admin/hours/${hoursId}`, { method: "DELETE" });
    setBusy(false);
    router.refresh();
  }

  return (
    <button
      onClick={onClick}
      disabled={busy}
      className="text-xs text-red-700 underline disabled:opacity-60"
    >
      {busy ? "…" : "Remove"}
    </button>
  );
}
