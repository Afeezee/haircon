"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function WorkingHoursForm({ stylistId }: { stylistId: string }) {
  const router = useRouter();
  const [dow, setDow] = useState<number>(1);
  const [start, setStart] = useState<string>("09:00");
  const [end, setEnd] = useState<string>("18:00");
  const [busy, setBusy] = useState(false);

  async function add() {
    setBusy(true);
    await fetch(`/api/admin/stylists/${stylistId}/hours`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ dayOfWeek: dow, startTime: start, endTime: end }),
    });
    setBusy(false);
    router.refresh();
  }

  return (
    <div className="mt-3 flex flex-wrap items-end gap-2 text-xs">
      <label>
        <span className="block">Day</span>
        <select
          value={dow}
          onChange={(e) => setDow(Number(e.target.value))}
          className="rounded-md border border-brand-200 px-1.5 py-1"
        >
          {DAYS.map((d, i) => (
            <option key={d} value={i}>
              {d}
            </option>
          ))}
        </select>
      </label>
      <label>
        <span className="block">Start</span>
        <input
          type="time"
          value={start}
          onChange={(e) => setStart(e.target.value)}
          className="rounded-md border border-brand-200 px-1.5 py-1"
        />
      </label>
      <label>
        <span className="block">End</span>
        <input
          type="time"
          value={end}
          onChange={(e) => setEnd(e.target.value)}
          className="rounded-md border border-brand-200 px-1.5 py-1"
        />
      </label>
      <button
        onClick={add}
        disabled={busy}
        className="rounded-md bg-brand-600 px-2 py-1 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {busy ? "…" : "Add"}
      </button>
    </div>
  );
}
