"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface Props {
  stylistId: string;
  allServices: { id: string; name: string }[];
  selectedIds: string[];
}

export function StylistServicesForm({
  stylistId,
  allServices,
  selectedIds,
}: Props) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<string>>(new Set(selectedIds));
  const [busy, setBusy] = useState(false);

  function toggle(id: string) {
    const next = new Set(selected);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSelected(next);
  }

  async function save() {
    setBusy(true);
    await fetch(`/api/admin/stylists/${stylistId}/services`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ serviceIds: Array.from(selected) }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="mt-2 space-y-1 text-sm">
      {allServices.map((s) => (
        <label key={s.id} className="flex items-center gap-2">
          <input
            type="checkbox"
            checked={selected.has(s.id)}
            onChange={() => toggle(s.id)}
          />
          <span>{s.name}</span>
        </label>
      ))}
      <button
        onClick={save}
        disabled={busy}
        className="mt-2 rounded-md bg-brand-600 px-3 py-1 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {busy ? "Saving…" : "Save"}
      </button>
    </div>
  );
}
