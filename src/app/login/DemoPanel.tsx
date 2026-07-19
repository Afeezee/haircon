"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { useRouter } from "next/navigation";
import type { DemoAccount } from "@/lib/demo";

// Renders the demo accounts as one-click sign-in cards. Because the panel is
// gated behind NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS the operator has to opt in
// to expose these credentials — this is intentional for a viva/demo deploy,
// not something a real salon would ever ship with.

export function DemoPanel({ accounts }: { accounts: DemoAccount[] }) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function signInAs(a: DemoAccount) {
    setBusy(a.email);
    setError(null);
    const res = await signIn("credentials", {
      email: a.email,
      password: a.password,
      redirect: false,
    });
    setBusy(null);
    if (res?.ok) {
      router.push("/");
      router.refresh();
    } else {
      setError("That account isn't seeded yet. Run `npm run db:seed` first.");
    }
  }

  return (
    <section className="rounded-2xl border border-dashed border-brand-300 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold uppercase tracking-wide text-brand-700">
            Try it instantly
          </h2>
          <p className="mt-1 text-xs text-brand-700">
            One-click sign in with a demo account.
          </p>
        </div>
        <span className="rounded-full bg-brand-100 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wide text-brand-700">
          Demo mode
        </span>
      </div>

      <ul className="mt-4 space-y-2">
        {accounts.map((a) => (
          <li
            key={a.email}
            className="flex items-center justify-between gap-3 rounded-lg border border-brand-100 bg-brand-50 p-3"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <span
                  className={`inline-block h-2 w-2 flex-shrink-0 rounded-full ${
                    a.role === "ADMIN"
                      ? "bg-brand-700"
                      : a.role === "STYLIST"
                        ? "bg-emerald-600"
                        : "bg-sky-600"
                  }`}
                />
                <span className="text-sm font-semibold">{a.label}</span>
              </div>
              <div className="mt-0.5 truncate text-xs text-brand-700">
                {a.email}
              </div>
              <div className="mt-0.5 text-[11px] text-brand-700">{a.hint}</div>
            </div>
            <button
              onClick={() => signInAs(a)}
              disabled={busy !== null}
              className="flex-shrink-0 rounded-md bg-brand-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-60"
            >
              {busy === a.email ? "Signing in…" : "Sign in"}
            </button>
          </li>
        ))}
      </ul>

      {error && (
        <div className="mt-3 rounded-md border border-red-300 bg-red-50 p-2 text-xs text-red-700">
          {error}
        </div>
      )}
    </section>
  );
}
