"use client";

import Link from "next/link";
import { signOut, useSession } from "next-auth/react";

export function Header() {
  const { data: session, status } = useSession();
  const user = session?.user;

  return (
    <header className="border-b border-brand-200 bg-white">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4">
        <Link href="/" className="text-xl font-bold text-brand-700">
          Haircon
        </Link>
        <nav className="flex items-center gap-4 text-sm">
          <Link href="/services" className="hover:text-brand-600">
            Services
          </Link>
          <Link href="/stylists" className="hover:text-brand-600">
            Stylists
          </Link>
          {user ? (
            <>
              <Link href="/bookings" className="hover:text-brand-600">
                My bookings
              </Link>
              {user.role === "STYLIST" && (
                <Link href="/stylist" className="hover:text-brand-600">
                  Stylist dashboard
                </Link>
              )}
              {user.role === "ADMIN" && (
                <Link href="/admin" className="hover:text-brand-600">
                  Admin
                </Link>
              )}
              <span className="text-brand-800">Hi, {user.name}</span>
              <button
                onClick={() => signOut({ callbackUrl: "/" })}
                className="rounded-md bg-brand-100 px-3 py-1.5 font-medium hover:bg-brand-200"
              >
                Log out
              </button>
            </>
          ) : status === "loading" ? null : (
            <>
              <Link href="/login" className="hover:text-brand-600">
                Log in
              </Link>
              <Link
                href="/register"
                className="rounded-md bg-brand-600 px-3 py-1.5 font-medium text-white hover:bg-brand-700"
              >
                Sign up
              </Link>
            </>
          )}
        </nav>
      </div>
    </header>
  );
}
