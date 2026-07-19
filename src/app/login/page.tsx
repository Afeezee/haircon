import Link from "next/link";
import { Suspense } from "react";
import { demoAccounts } from "@/lib/demo";
import { LoginForm } from "./LoginForm";
import { DemoPanel } from "./DemoPanel";

// Server component wrapper — reads the demo credential env on the server
// (never ships DEMO_*_PASSWORD to the browser bundle unless the panel is
// rendered, and even then only the values the operator opted in to).

export default function LoginPage() {
  const showDemo = process.env.NEXT_PUBLIC_SHOW_DEMO_CREDENTIALS === "true";
  const accounts = showDemo ? demoAccounts() : [];

  return (
    <div className="mx-auto max-w-md space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Log in to Haircon</h1>
        <p className="mt-2 text-sm text-brand-800">
          New here?{" "}
          <Link href="/register" className="text-brand-600 underline">
            Create an account
          </Link>
          .
        </p>
      </div>

      <Suspense fallback={<div className="text-sm">Loading…</div>}>
        <LoginForm />
      </Suspense>

      {accounts.length > 0 && <DemoPanel accounts={accounts} />}
    </div>
  );
}
