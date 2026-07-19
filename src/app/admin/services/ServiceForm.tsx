"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function ServiceForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/services", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        description: form.get("description"),
        durationMinutes: Number(form.get("durationMinutes")),
        price: Number(form.get("price")),
        imageUrl: form.get("imageUrl"),
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not create service");
      return;
    }
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <Field name="name" label="Name" required />
      <Field name="description" label="Description" />
      <Field
        name="durationMinutes"
        label="Duration (minutes)"
        type="number"
        min={5}
        required
      />
      <Field name="price" label="Price (₦)" type="number" min={0} required />
      <Field
        name="imageUrl"
        label="Image URL (optional)"
        type="url"
        placeholder="https://…"
      />
      {error && <div className="text-sm text-red-700">{error}</div>}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg bg-brand-600 py-2 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {busy ? "Saving…" : "Add service"}
      </button>
    </form>
  );
}

function Field({
  label,
  ...inputProps
}: React.InputHTMLAttributes<HTMLInputElement> & { label: string }) {
  return (
    <label className="block">
      <span className="text-xs font-medium">{label}</span>
      <input
        {...inputProps}
        className="mt-1 w-full rounded-md border border-brand-200 px-2 py-1.5 focus:border-brand-500 focus:outline-none"
      />
    </label>
  );
}
