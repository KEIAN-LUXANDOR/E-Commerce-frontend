import { NextResponse, type NextRequest } from "next/server";
import { isMarketCountryCode, MARKET_COOKIE_NAME } from "@/lib/market/countries";
import {
  CLIENT_IP_HEADER,
  GEO_COOKIE_MAX_AGE,
  GEO_COOKIE_NAME,
  PROXY_SECRET_HEADER,
  clientIpFromCloudflare,
  countryFromCloudflare,
} from "@/lib/market/geo";

const SESSION_COOKIE = "JSESSIONID";

function forwardToApi(request: NextRequest) {
  const headers = new Headers(request.headers);
  headers.delete(CLIENT_IP_HEADER);
  headers.delete(PROXY_SECRET_HEADER);

  const secret = process.env.CLIENT_IP_FORWARD_SECRET?.trim();
  const clientIp = clientIpFromCloudflare(request.headers.get("cf-connecting-ip"));
  if (secret && clientIp) {
    headers.set(CLIENT_IP_HEADER, clientIp);
    headers.set(PROXY_SECRET_HEADER, secret);
  }
  return NextResponse.next({ request: { headers } });
}

function rememberVisitorCountry(request: NextRequest, response: NextResponse) {
  const savedCountry = request.cookies.get(MARKET_COOKIE_NAME)?.value;
  const detectedCountry = request.cookies.get(GEO_COOKIE_NAME)?.value;
  if (
    (savedCountry && isMarketCountryCode(savedCountry)) ||
    (detectedCountry && isMarketCountryCode(detectedCountry))
  ) return response;

  const country = countryFromCloudflare(request.headers.get("cf-ipcountry"));
  if (!country) return response;

  response.cookies.set(GEO_COOKIE_NAME, country, {
    path: "/",
    maxAge: GEO_COOKIE_MAX_AGE,
    sameSite: "lax",
    secure: request.nextUrl.protocol === "https:",
    httpOnly: false,
  });
  return response;
}

function authorizationUnavailable() {
  return new NextResponse("Admin authorization is temporarily unavailable. Please try again later.", {
    status: 503,
    headers: {
      "Cache-Control": "no-store",
      "Retry-After": "30",
    },
  });
}

async function protectRoutes(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const hasSessionCookie = request.cookies.has(SESSION_COOKIE);

  // 1. Protect customer account & checkout routes
  if (pathname.startsWith("/account") || pathname.startsWith("/checkout")) {
    if (!hasSessionCookie) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  // 2. Protect Admin routes (Owner / Admin access level only)
  if (
    pathname.startsWith("/admin") &&
    !pathname.startsWith("/admin/login") &&
    !pathname.startsWith("/admin/unauthorized")
  ) {
    if (!hasSessionCookie) {
      const adminLoginUrl = new URL("/admin/login", request.url);
      adminLoginUrl.searchParams.set("next", `${pathname}${search}`);
      return NextResponse.redirect(adminLoginUrl);
    }

    if (process.env.NEXT_PUBLIC_USE_MOCK_API === "false") {
      const apiBase = (process.env.API_URL ?? "http://localhost:8080").replace(/\/+$/, "");
      try {
        const res = await fetch(`${apiBase}/api/v1/auth/me`, {
          headers: { cookie: request.headers.get("cookie") ?? "" },
          cache: "no-store",
        });

        if (res.status === 401) {
          const adminLoginUrl = new URL("/admin/login", request.url);
          adminLoginUrl.searchParams.set("next", `${pathname}${search}`);
          return NextResponse.redirect(adminLoginUrl);
        }

        if (!res.ok) {
          console.error(`Admin authorization check failed with status ${res.status}`);
          return authorizationUnavailable();
        }

        const user = (await res.json()) as { role?: string };
        if (user.role !== "ADMIN" && user.role !== "OWNER") {
          return NextResponse.redirect(new URL("/admin/unauthorized", request.url));
        }
      } catch (error) {
        console.error("Admin authorization check failed", error);
        return authorizationUnavailable();
      }
    }
  }

  return NextResponse.next();
}

export async function proxy(request: NextRequest) {
  if (request.nextUrl.pathname === "/api" || request.nextUrl.pathname.startsWith("/api/")) {
    return forwardToApi(request);
  }
  return rememberVisitorCountry(request, await protectRoutes(request));
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|images/|favicon\\.ico|robots\\.txt|sitemap\\.xml|.*\\.(?:png|jpe?g|gif|webp|avif|svg|ico|mp4|mov|webm|woff2?|ttf|css|js|map|txt|xml|pdf)$).*)",
  ],
};
