// Role-based route protection. Runs at the edge before the request reaches a
// page/route handler. The role travels in the JWT (see src/lib/auth.ts) so we
// can gate routes without hitting the database.

import { withAuth } from "next-auth/middleware";
import { NextResponse } from "next/server";

export default withAuth(
  function middleware(req) {
    const { pathname } = req.nextUrl;
    const role = req.nextauth.token?.role;

    if (pathname.startsWith("/admin") && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    if (pathname.startsWith("/stylist") && role !== "STYLIST" && role !== "ADMIN") {
      return NextResponse.redirect(new URL("/", req.url));
    }
    return NextResponse.next();
  },
  {
    callbacks: {
      // withAuth's default `authorized` check just verifies a token exists.
      // We return true so the middleware function above always runs and can
      // decide per-path.
      authorized: ({ token }) => !!token,
    },
    pages: { signIn: "/login" },
  },
);

export const config = {
  matcher: [
    "/admin/:path*",
    "/stylist/:path*",
    "/bookings/:path*",
    "/book/:path*",
  ],
};
