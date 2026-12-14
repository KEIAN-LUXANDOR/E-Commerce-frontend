/** Server-side base URL of the Spring Boot API, never exposed to the browser. */
export const API_URL =
  process.env.API_INTERNAL_URL?.trim() ||
  process.env.API_URL?.trim() ||
  "http://localhost:8080";

/** Resolve the backend base path at request time for server-side authorization checks. */
export function getServerApiBase() {
  const apiUrl =
    process.env.API_INTERNAL_URL?.trim() ||
    process.env.API_URL?.trim() ||
    "http://localhost:8080";
  return `${apiUrl.replace(/\/+$/, "")}/api/v1`;
}

/** Base path for server-side requests to the Spring Boot API. */
export const SERVER_API_BASE = `${API_URL.replace(/\/+$/, "")}/api/v1`;

/**
 * Base path the BROWSER calls. Calls go to /api/... on our own domain and are
 * forwarded to Spring Boot's /api/v1/... routes by the rewrite in next.config.ts,
 * so the session cookie stays first-party.
 */
export const BROWSER_API_BASE = "/api";
export const USE_MOCK = process.env.NEXT_PUBLIC_USE_MOCK_API === "true";
