import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

const PUBLIC_PATHS = ["/login", "/register", "/_next", "/favicon.ico"];

export function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  // Allow public pages and API routes
  if (
    PUBLIC_PATHS.some(path => pathname.startsWith(path)) ||
    pathname.startsWith("/api")
  ) {
    return NextResponse.next();
  }

  // Get token from cookies (adjust cookie name if needed)
  const token = req.cookies.get("cms_token")?.value; // <- note your API sets 'cms_token'

  // If no token, redirect to login
  if (!token) {
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/login";
    return NextResponse.redirect(loginUrl);
  }

  // If token exists and user is trying to access "/", redirect to dashboard
  if (pathname === "/") {
    const dashboardUrl = req.nextUrl.clone();
    dashboardUrl.pathname = "/dashboard"; // replace with your main dashboard route
    return NextResponse.redirect(dashboardUrl);
  }

  return NextResponse.next();
}
