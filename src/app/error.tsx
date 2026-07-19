"use client";

// Top-level error boundary. Next.js will call this any time a segment inside
// (main) throws. Useful during a viva when a Neon connection blip would
// otherwise show a blank screen.

import { useEffect } from "react";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="mx-auto max-w-lg rounded-xl bg-white p-8 shadow-sm">
      <h1 className="text-2xl font-bold text-red-800">Something went wrong</h1>
      <p className="mt-2 text-sm text-brand-800">
        {error.message || "An unexpected error occurred."}
      </p>
      <button
        onClick={() => reset()}
        className="mt-4 rounded-md bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
      >
        Try again
      </button>
    </div>
  );
}
