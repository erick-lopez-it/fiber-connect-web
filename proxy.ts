import { type NextRequest, NextResponse } from "next/server";
import { API_CONFIG } from "./shared/config/api.config";
import { SESSION_HINT_COOKIE } from "./shared/config/auth-session.config";
import { isPanelOnlyMode } from "./shared/config/panel-mode.config";

const ACCESS_COOKIES = ["access_token", "__Host-access_token"] as const;
const REFRESH_COOKIES = ["refresh_token", "__Host-refresh_token"] as const;

const PANEL_ALLOWED_EXACT_PATHS = new Set([
  "/login",
  "/api/health",
  "/favicon.ico",
  "/icon.png",
  "/apple-icon.png",
  "/robots.txt",
  "/sitemap.xml",
  "/logo.svg",
  "/logo_dark.svg",
  "/opengraph-image",
]);

function hasAnyCookie(request: NextRequest, names: readonly string[]): boolean {
  return names.some((name) => Boolean(request.cookies.get(name)?.value));
}

function isDashboardPath(pathname: string): boolean {
  return pathname === "/dashboard" || pathname.startsWith("/dashboard/");
}

function isPanelModeAllowedPath(pathname: string): boolean {
  if (PANEL_ALLOWED_EXACT_PATHS.has(pathname)) return true;
  if (isDashboardPath(pathname)) return true;
  if (pathname === "/api/v1" || pathname.startsWith("/api/v1/")) return true;
  if (pathname.startsWith("/_next/")) return true;
  if (pathname.startsWith("/opengraph-image-")) return true;
  return false;
}

function isSafeDashboardTarget(target: string): boolean {
  for (let i = 0; i < target.length; i += 1) {
    const code = target.charCodeAt(i);
    if (code <= 0x1f || code === 0x7f || code === 0x5c) return false;
  }
  return (
    target === "/dashboard" ||
    target.startsWith("/dashboard/") ||
    target.startsWith("/dashboard?")
  );
}

function sharesApiHost(request: NextRequest): boolean {
  try {
    const apiHost = new URL(API_CONFIG.BASE_URL).hostname.toLowerCase();
    const requestHost = request.nextUrl.hostname.toLowerCase();
    return apiHost === requestHost;
  } catch {
    return false;
  }
}

function createUncachedRedirect(url: URL): NextResponse {
  const response = NextResponse.redirect(url);
  response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("Vary", "Cookie");
  response.headers.set("X-Robots-Tag", "noindex, nofollow, noarchive");
  return response;
}

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const apiCookiesReadable = sharesApiHost(request);
  const hasAccess = apiCookiesReadable && hasAnyCookie(request, ACCESS_COOKIES);
  const hasRefresh =
    apiCookiesReadable && hasAnyCookie(request, REFRESH_COOKIES);
  const hasHint = request.cookies.get(SESSION_HINT_COOKIE)?.value === "1";
  const hasSession = hasAccess || hasRefresh || hasHint;
  const isExpiredRedirect =
    request.nextUrl.searchParams.get("session") === "expired";
  const isDashboardRoute = isDashboardPath(pathname);

  if (isPanelOnlyMode() && !isPanelModeAllowedPath(pathname)) {
    const destination = hasSession ? "/dashboard" : "/login";
    return createUncachedRedirect(new URL(destination, request.url));
  }

  if (isDashboardRoute && !hasSession) {
    const loginUrl = new URL("/login", request.url);
    const nextPath = `${pathname}${search}`;
    if (isSafeDashboardTarget(nextPath)) {
      loginUrl.searchParams.set("next", nextPath);
    }
    return createUncachedRedirect(loginUrl);
  }

  if (pathname === "/login" && hasAccess && hasHint && !isExpiredRedirect) {
    return createUncachedRedirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon\\.ico|icon\\.png|apple-icon\\.png|robots\\.txt|sitemap\\.xml|opengraph-image|logo\\.svg|logo_dark\\.svg|api/health$|api/v1(?:/|$)).*)",
  ],
};
