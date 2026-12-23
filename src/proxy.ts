import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

const PROTECTED_PREFIXES = ["/settings", "/admin", "/dashboard"];
const AUTH_PAGES = ["/login", "/register"];

function applySecurityHeaders(response: NextResponse): NextResponse {
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set(
    "Permissions-Policy",
    "camera=(), microphone=(), geolocation=()",
  );
  return response;
}

export const proxy = auth((req) => {
  const { pathname, search } = req.nextUrl;
  const sessionUser = req.auth?.user;

  if (sessionUser?.isBanned && !pathname.startsWith("/api/auth")) {
    const loginUrl = new URL("/login?error=Suspended", req.url);
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  const isProtected = PROTECTED_PREFIXES.some((prefix) =>
    pathname.startsWith(prefix),
  );
  if (isProtected && !sessionUser) {
    const loginUrl = new URL("/login", req.url);
    loginUrl.searchParams.set("callbackUrl", `${pathname}${search}`);
    return applySecurityHeaders(NextResponse.redirect(loginUrl));
  }

  if (pathname.startsWith("/admin") && sessionUser?.role !== "ADMIN") {
    return applySecurityHeaders(NextResponse.redirect(new URL("/", req.url)));
  }

  const isAuthPage = AUTH_PAGES.some((page) => pathname === page);
  if (isAuthPage && sessionUser && !sessionUser.isBanned) {
    const target = sessionUser.username
      ? `/u/${sessionUser.username}`
      : "/settings";
    return applySecurityHeaders(NextResponse.redirect(new URL(target, req.url)));
  }

  return applySecurityHeaders(NextResponse.next());
});

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
