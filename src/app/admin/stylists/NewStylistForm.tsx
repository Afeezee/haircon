"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function NewStylistForm() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setBusy(true);
    setError(null);
    const res = await fetch("/api/admin/stylists", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: form.get("name"),
        email: form.get("email"),
        password: form.get("password"),
        bio: form.get("bio"),
      }),
    });
    setBusy(false);
    if (!res.ok) {
      const data = (await res.json().catch(() => ({}))) as { error?: string };
      setError(data.error ?? "Could not create stylist");
      return;
    }
    e.currentTarget.reset();
    router.refresh();
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <Field name="name" label="Name" required />
      <Field name="email" label="Email" type="email" required />
      <Field
        name="password"
        label="Temporary password"
        type="password"
        minLength={8}
        required
      />
      <Field name="bio" label="Short bio" />
      {error && <div className="text-sm text-red-700">{error}</div>}
      <button
        type="submit"
        disabled={busy}
        className="w-full rounded-lg bg-brand-600 py-2 font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
      >
        {busy ? "Saving…" : "Create stylist"}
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
