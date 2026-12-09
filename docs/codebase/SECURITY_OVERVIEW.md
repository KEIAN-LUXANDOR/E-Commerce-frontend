# Security Overview

**Reviewed:** 2026-12-04
**Scope:** Frontend repository and security-related evidence recorded in its
documentation. This is an implementation overview, not a penetration test,
formal audit, or guarantee that the deployed system is secure.

## Executive summary

The frontend delegates authentication, session creation, authorization, data
validation, and business rules to the Spring Boot backend. It includes a
centralized API client that sends the session cookie and adds CSRF tokens to
protected browser mutations. A Next.js proxy redirects unauthenticated visitors
from protected pages and checks backend roles for admin pages when running
against the live API.

These are defense-in-depth and integration behaviors, not substitutes for
backend authorization. The current evidence does **not** establish that every
backend endpoint enforces access control, that production cookie and transport
settings are correct, or that all security headers and deployment protections
are configured.

## Security boundaries

```text
Browser
  -> same-origin /api requests (when live API rewrites are enabled)
  -> Next.js frontend and route proxy
  -> Spring Boot API (session, CSRF, authorization, validation)
  -> database and external services
```

- The frontend must not be treated as the authority for access to customer,
  order, payment, or admin data.
- The backend must enforce authentication and authorization on every protected
  API operation, regardless of what the UI or Next.js proxy permits.
- `API_URL` is used by server-side requests and rewrites. The browser normally
  calls the same-origin `/api` path.
- Feature switches control UI/API availability. They are **not** authorization
  controls.

## Controls present in the frontend

| Area | Current behavior | Evidence and limits |
|---|---|---|
| Session requests | `apiFetch` sends requests with `credentials: "include"`. Browser requests use `/api`, which the Next.js rewrite forwards to the configured API in live mode. | [API client](../../src/lib/api/client.ts), [API config](../../src/lib/api/config.ts), [Next config](../../next.config.ts). Cookie security attributes for the production session are controlled by the backend and were not verified here. |
| CSRF | For non-GET requests outside an explicit public/pre-auth allowlist, the client fetches `/auth/csrf` and sends `X-CSRF-TOKEN`. A 403 response whose detail mentions CSRF triggers one token refresh and retry. | [API client](../../src/lib/api/client.ts). The backend must validate the token; the frontend behavior alone does not prevent CSRF. |
| Authentication routes | Login, registration, verification, password recovery, and public contact calls are excluded from the CSRF header flow. | [API client](../../src/lib/api/client.ts), [auth API](../../src/lib/api/auth.ts). These endpoints still need appropriate server-side abuse controls and validation. |
| Protected pages | Requests to `/account/*` and `/checkout/*` without a `JSESSIONID` cookie are redirected to login with a `next` path. | [Route proxy](../../src/proxy.ts). Cookie presence is only a navigation check, not proof of an authorized backend session. |
| Admin page gate | In live-API mode, the proxy forwards the session cookie to backend `/auth/me`; only `ADMIN` and `OWNER` roles continue. A 401 redirects to admin login; role mismatch redirects to unauthorized; backend/network errors return 503 with `Cache-Control: no-store`. | [Route proxy](../../src/proxy.ts), [proxy tests](../../src/proxy.test.ts). The backend must independently authorize admin API requests. |
| Guest cart | Guest cart identifiers are stored locally; server prices and availability remain authoritative and are refreshed through API flows. | [Cart module](../../src/lib/shop/cart.ts). Local storage is user-controlled and must never be treated as trusted order data or as a place for session secrets. |
| Market preference | The country preference cookie is written with `SameSite=Lax`, path `/`, an expiry, and `Secure` on HTTPS. | [Market provider](../../src/components/market/MarketProvider.tsx). It is a client-readable display preference, not an authentication credential. |
| JSON-LD output | Breadcrumb structured data escapes `<` before inserting serialized JSON-LD into its script element. | [Breadcrumb component](../../src/components/layout/Breadcrumbs.tsx). This is a narrow, observed output-encoding measure, not a general sanitizer. |

The development stand-in API creates a mock `JSESSIONID` with `HttpOnly` and
`SameSite=Lax`; it is not evidence of production backend cookie settings.
Inspect the real backend's `Set-Cookie` behavior and HTTPS deployment settings
separately.

## Security-related changes recorded as completed

The [project repair log](../PROJECT_REPAIR_LOG.md) records these changes:

1. **Centralized API request handling.** Browser/server API bases, credentials,
   CSRF behavior, JSON request encoding, and backend error conversion were
   consolidated in the shared API client. This reduces duplicated request
   behavior; backend enforcement remains necessary.
2. **Removed fake success behavior for unsupported operations.** Unsupported
   order/admin actions were changed to use feature-gated APIs or report an
   unavailable state instead of claiming a mutation succeeded. This improves
   correctness and avoids misleading users; it is not a substitute for
   authorization.
3. **Added fail-closed admin page checks.** Proxy tests cover backend errors,
   network failure, non-admin role rejection, and `ADMIN`/`OWNER` acceptance.
   The tests cover the page gate only, not backend endpoint authorization.
4. **Kept guest cart data non-authoritative.** Cart synchronization and checkout
   use backend data for signed-in operations and authoritative prices/
   availability rather than trusting browser-supplied totals.

These are the fixes and controls evidenced by the repository. No claim is made
that a complete security issue inventory has been remediated.

## Known issues and items not verified

| Status | Item | Required follow-up |
|---|---|---|
| Previously reported; not verified fixed | The project concerns document records `management.endpoint.health.show-details=always` for the backend's public health endpoint, which may expose component details. | Confirm the backend's current configuration. Hide health details from unauthenticated public callers or protect a separate detailed endpoint. This is a backend task. |
| Not verified | Backend authorization for each customer/admin API route. | Confirm each endpoint checks the authenticated principal and required role/ownership server-side. Do not rely on the UI or `src/proxy.ts`. |
| Not verified | Production session cookie flags, rotation, expiry, logout invalidation, and HTTPS-only behavior. | Inspect backend session configuration and actual production response headers; use secure cookie settings appropriate to the deployment. |
| Not verified | Deployment security headers such as CSP, HSTS, frame restrictions, MIME sniffing protection, and referrer policy. | Check hosting/CDN and application responses. No such policy was found in the inspected `next.config.ts`; deployment may configure headers elsewhere. |
| Not configured/found in inspected frontend | Automated dependency/security scanning and a security policy/check in CI. | Decide on a scanner and CI gate, then review and triage findings. No dependency audit or CI security scan is claimed by this document. |
| Not verified | Authentication endpoint rate limits, password-reset/verification token handling, logging redaction, and backend input validation. | Verify backend controls and tests; do not infer them from frontend forms. |
| Deployment requirement | Admin role lookup is performed only when `NEXT_PUBLIC_USE_MOCK_API === "false"`. | Ensure deployed environments use live API mode and never expose the development stand-in API. The backend remains the final authorization boundary. |
| Not verified | `API_URL` integrity and allowed destinations in production. | Set it only through trusted deployment configuration and confirm it targets the intended backend over HTTPS. |

The reported health-endpoint concern and absence of an automated security
scanner are documented in [Codebase Concerns](./CONCERNS.md). They should be
treated as open/unverified until the relevant backend or deployment evidence is
reviewed.

## Security-related tests currently evidenced

`src/proxy.test.ts` contains five cases:

- Returns 503 with `Cache-Control: no-store` and `Retry-After` when the backend
  returns an error.
- Returns 503 when the backend cannot be reached.
- Redirects a customer role away from admin pages.
- Allows the `ADMIN` role.
- Allows the `OWNER` role.

Other unit/component tests exercise authentication forms, API behavior, and
cart flows, but passing those tests is not a security audit. No dedicated
security-scanner result, penetration test, live authorization test suite, or
browser security test was found in the reviewed frontend documentation and
configuration.

## Deployment and maintenance checklist

- [ ] Run only with the intended live API configuration in production; keep
  mock API tooling out of production.
- [ ] Use HTTPS and verify production session cookie attributes and lifecycle.
- [ ] Confirm backend authorization on every protected API route, including
  ownership checks for account-specific data.
- [ ] Confirm CSRF validation server-side for cookie-authenticated mutations;
  review the public/pre-auth endpoint allowlist when adding routes.
- [ ] Hide or protect detailed health information.
- [ ] Verify security headers at the deployed edge/application response.
- [ ] Keep secrets out of frontend `NEXT_PUBLIC_*` variables and client bundles.
- [ ] Add dependency/security scanning and CI checks if required by the
  project's release policy.
- [ ] Re-run relevant tests and review backend/deployment evidence after
  security-related changes.

## References

- [Codebase Concerns](./CONCERNS.md)
- [Project Repair Log](../PROJECT_REPAIR_LOG.md)
- [Frontend API route inventory](../API-ROUTES.md)
- [Frontend guide](../FRONTEND_GUIDE.md)
- [Architecture](./ARCHITECTURE.md)
