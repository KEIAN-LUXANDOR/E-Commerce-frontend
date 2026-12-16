import { NextResponse, type NextRequest } from "next/server";
import createMiddleware from "next-intl/middleware";
import { routing } from "@/i18n/routing";

const SESSION_COOKIE = "JSESSIONID";
const handleI18nRouting = createMiddleware(routing);

function localeFromPath(pathname: string) {
  const firstSegment = pathname.split("/")[1];
  return routing.locales.includes(firstSegment as (typeof routing.locales)[number])
    ? firstSegment
    : null;
}

function stripLocale(pathname: string) {
  if (!localeFromPath(pathname)) return pathname;
  return `/${pathname.split("/").slice(2).join("/")}`;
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
  const pathname = stripLocale(request.nextUrl.pathname);
  const { search } = request.nextUrl;
  const hasSessionCookie = request.cookies.has(SESSION_COOKIE);
  const localePrefix = localeFromPath(request.nextUrl.pathname);

  if (pathname.startsWith("/account") || pathname.startsWith("/checkout")) {
    if (!hasSessionCookie) {
      const loginUrl = new URL(`${localePrefix ? `/${localePrefix}` : ""}/login`, request.url);
      loginUrl.searchParams.set("next", `${request.nextUrl.pathname}${search}`);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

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
        const response = await fetch(`${apiBase}/api/v1/auth/me`, {
          headers: { cookie: request.headers.get("cookie") ?? "" },
          cache: "no-store",
        });

        if (response.status === 401) {
          const adminLoginUrl = new URL("/admin/login", request.url);
          adminLoginUrl.searchParams.set("next", `${pathname}${search}`);
          return NextResponse.redirect(adminLoginUrl);
        }

        if (!response.ok) {
          console.error(`Admin authorization check failed with status ${response.status}`);
          return authorizationUnavailable();
        }

        const user = (await response.json()) as { role?: string };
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
    return NextResponse.next();
  }

  const protectedResponse = await protectRoutes(request);
  if (protectedResponse.status !== 200 || protectedResponse.headers.has("location")) {
    return protectedResponse;
  }

  if (stripLocale(request.nextUrl.pathname).startsWith("/admin")) {
    return protectedResponse;
  }

  return handleI18nRouting(request);
}

export const config = {
  matcher: ["/((?!api|trpc|_next|_vercel|.*\\..*).*)"],
};
