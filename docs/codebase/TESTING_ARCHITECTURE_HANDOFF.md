# Testing and Architecture Handoff for AI Agents

This document is the current handoff for an AI agent continuing testing work in
the frontend repository. It records the test architecture, verified results,
prior testing work, limits of the evidence, and safe next steps. It supplements
the broader [Architecture](./ARCHITECTURE.md) and [Testing](./TESTING.md)
documents; use the current generated `TEST_REPORT.md` for the latest coverage
numbers if this handoff becomes stale.

## Repository and application architecture

This repository is the Next.js frontend for an e-commerce diamond store. The
backend is a separate Spring Boot application; the frontend does not connect to
the database directly.

```text
Browser URL
  -> Next.js App Router page/layout (src/app)
  -> feature UI (src/components)
  -> typed API adapter / browser store (src/lib)
  -> Spring Boot API (/api/v1)
  -> typed response, API error, or feature-unavailable state
  -> rendered UI / updated client state
```

Key boundaries:

| Area | Responsibility | Testing implication |
|---|---|---|
| `src/app/` | Routes, URL parameters, metadata, server composition | Test route output, query parsing, loading/error/empty states, and navigation-relevant links. |
| `src/components/` | Feature UI and user interactions | Render with React Testing Library; assert accessible output and user-visible behavior. |
| `src/lib/api/` | HTTP methods, request payloads, response/error conversion | Unit-test fetch calls, headers/CSRF, request serialization, and propagated errors with mocked fetch. |
| `src/lib/catalog/` | Catalog query and product helpers | Unit-test parsing, normalization, serialization, and edge cases. |
| `src/lib/shop/` | Guest/server cart and wishlist transitions | Unit-test local persistence, API synchronization, migration, and failure paths. |
| `src/lib/types/` | API/domain contracts | Types aid compile-time checks but do not validate arbitrary runtime API payloads. |
| `src/config/` | Feature switches | Test disabled features do not call unavailable endpoints. |

Server Components are used for route composition and public catalog reads;
Client Components own interactive and browser-dependent behavior. Backend data
is authoritative for availability, account data, cart totals, and orders.
Guest cart/wishlist state may be local and synchronized after sign-in. Money is
stored as integer paise and formatted at the UI boundary.

Useful architecture references:

- `src/lib/api/client.ts` — browser/server API request behavior and `ApiError`.
- `src/lib/api/products.ts` — server catalog access.
- `src/lib/shop/cart.ts` and `src/lib/shop/wishlist.ts` — cart/wishlist behavior.
- `src/lib/local-store.ts` — external-store/local persistence helpers.
- `src/config/features.ts` — endpoint feature switches.
- `src/app/diamonds/[[...type]]/page.tsx` — catalog route and query-driven composition.

There are legacy storefront modules alongside the active `catalog/`, `diamond/`,
and `checkout/` features. Confirm a module is part of the active route before
spending coverage effort on it.

## Test stack and organization

- **Runner:** Vitest 5, configured in `vitest.config.mts`.
- **Component environment:** jsdom.
- **UI testing:** React Testing Library and `@testing-library/jest-dom`.
- **Mocks/assertions:** Vitest `vi` and `expect`.
- **Type checking:** TypeScript via the project scripts.
- **Alias:** `@/` resolves to `src/`.
- **Test discovery:** `src/**/*.{test,spec}.{ts,tsx}`.
- **Shared setup:** `src/test/setup.ts` registers jest-dom matchers and
  performs Testing Library cleanup after each test.

Tests are colocated with modules or grouped in `__tests__` directories:

```text
src/
  app/**/__tests__/             Route and page tests
  components/<feature>/__tests__/ UI/component tests
  components/ui/*.test.tsx     Shared UI primitive tests
  lib/*.test.ts                Store, auth, utility tests
  lib/api/*.test.ts            API adapter tests
  lib/catalog/__tests__/       Catalog helpers
  lib/market/__tests__/        Address/market behavior
  utils/__tests__/             Shared utility tests
```

Current component test areas include account, address, admin, auth, catalog,
checkout, common, contact, diamond, home, layout, market, orders, product, and
UI primitives. This coverage map does not mean every component or state is
covered; consult `.test-report/coverage/index.html` for individual gaps.

Existing conventions:

1. Prefer assertions against roles, labels, accessible names, and visible
   behavior rather than implementation details.
2. Mock network/API boundaries and Next navigation when a test is not intended
   to exercise the real service.
3. Use realistic typed fixtures for products, orders, customers, and addresses.
4. Cover success plus meaningful loading, empty, invalid, error, disabled, or
   boundary states where the component supports them.
5. Keep component tests isolated from live backend services and databases.
6. Route tests for async Server Components may call the page and its async
   child directly; preserve explicit element/type guards to keep test code
   type-safe.

For example, `src/components/admin/__tests__/AdminBits.test.tsx` tests both the
visible admin building blocks and `useAdminQuery` success, reload, feature-off,
and disabled-feature behavior.

## How to run and interpret tests

Run commands from the frontend repository root:

```powershell
npm test
npm test -- src/components
npm run test:report -- --all
npm run test:report -- --all --maxWorkers=2
npm run typecheck
npm run lint
npm run build
```

`npm run test:report` writes/updates:

- `TEST_REPORT.md` — pass/fail and coverage summary, including uncovered source.
- `.test-report/results.json` — Vitest result data.
- `.test-report/coverage/index.html` — file-by-file annotated coverage.

Always use `--all` for a whole-`src` coverage claim. Without it, coverage
includes only source files loaded by tests and can overstate project coverage.
The report script excludes test files, `src/test/**`, and declaration files for
all-source measurement. Its default file-level low-coverage listing threshold
is 80% lines; that per-file listing threshold is not a global coverage gate.
The script accepts Vitest filters and `--maxWorkers=<n>` for memory-constrained
machines.

`npm run typecheck` is the project's full check (`next typegen && tsc --noEmit`);
it includes test TypeScript. `npm run lint` checks `src`. The production build
checks the Next application build, not end-to-end user workflows.

## Testing performed to date

### Latest frontend verification

Latest report: `TEST_REPORT.md`, generated **2026-12-04** with
`npm run test:report -- --all`.

| Measure | Latest result |
|---|---:|
| Test files | 102 passed, 0 failed |
| Tests | 333 passed, 0 failed |
| Lines | 87.1% (3090/3546) |
| Branches | 80.8% (2663/3296) |
| Functions | 80.4% (993/1235) |

The original target of at least 80% branch and function coverage was met in
this report. Coverage is not a claim that every file is tested; many individual
routes/components remain below 80% lines or unexecuted. The generated report
lists those files and line locations.

### Complete suite-by-suite result inventory

The following inventory is from `.test-report/results.json` generated by the
latest all-source run on 2026-12-04. Every listed test case passed; there were
zero failed, pending, or todo tests. The number after each file is its passed
test-case count. The JSON file retains the full individual test names,
durations, and assertion statuses.

```text
src/app/(auth)/verify-email/page.test.tsx — 2 passed
src/app/about/__tests__/page.test.tsx — 1 passed
src/app/account/vault/page.test.tsx — 3 passed
src/app/admin/__tests__/admin-list-pages.test.tsx — 3 passed
src/app/admin/login/page.test.tsx — 2 passed
src/app/api/auth/me/route.test.ts — 3 passed
src/app/contact/__tests__/page.test.tsx — 2 passed
src/app/diamonds/[[...type]]/__tests__/page.test.tsx — 3 passed
src/app/education/__tests__/page.test.tsx — 1 passed
src/app/faq/__tests__/page.test.tsx — 2 passed
src/app/order-tracking/__tests__/page.test.tsx — 3 passed
src/app/search/page.test.tsx — 3 passed
src/components/account/__tests__/account.test.tsx — 1 passed
src/components/account/__tests__/AdminBits.test.tsx — 3 passed
src/components/account/__tests__/NavAndMarket.test.tsx — 2 passed
src/components/account/__tests__/order-history.test.tsx — 12 passed
src/components/account/__tests__/ProfileEditor.test.tsx — 4 passed
src/components/address/__tests__/AddressEntryForm.test.tsx — 3 passed
src/components/admin/__tests__/admin.test.tsx — 2 passed
src/components/admin/__tests__/AdminBits.test.tsx — 2 passed
src/components/admin/__tests__/AdminEnquiries.test.tsx — 5 passed
src/components/admin/__tests__/AdminOrderDetail.test.tsx — 3 passed
src/components/admin/__tests__/AdminReturnDetail.test.tsx — 3 passed
src/components/admin/__tests__/AdminShell.test.tsx — 4 passed
src/components/admin/__tests__/coupons-page.test.tsx — 5 passed
src/components/admin/__tests__/csv-wizard.test.tsx — 2 passed
src/components/admin/__tests__/DashboardAndClientDetail.test.tsx — 3 passed
src/components/admin/__tests__/diamond-form.test.tsx — 5 passed
src/components/admin/__tests__/DiamondList.test.tsx — 2 passed
src/components/admin/__tests__/packing-desk.test.tsx — 2 passed
src/components/auth/__tests__/AddressBook.test.tsx — 3 passed
src/components/auth/__tests__/auth-forms.test.tsx — 6 passed
src/components/auth/__tests__/password-recovery.test.tsx — 4 passed
src/components/catalog/__tests__/FilterPanel.test.tsx — 4 passed
src/components/catalog/__tests__/ListingState.test.tsx — 3 passed
src/components/catalog/__tests__/Pagination.test.tsx — 2 passed
src/components/catalog/__tests__/WishlistView.test.tsx — 3 passed
src/components/checkout/__tests__/address-selector.test.tsx — 3 passed
src/components/checkout/__tests__/CartView.test.tsx — 3 passed
src/components/checkout/__tests__/checkout.test.tsx — 6 passed
src/components/common/__tests__/ContentPage.test.tsx — 2 passed
src/components/contact/__tests__/ContactForm.test.tsx — 3 passed
src/components/diamond/__tests__/BuyBox.test.tsx — 2 passed
src/components/diamond/__tests__/CertificateModal.test.tsx — 2 passed
src/components/diamond/__tests__/DiamondGallery.test.tsx — 2 passed
src/components/diamond/__tests__/GradeScale.test.tsx — 2 passed
src/components/diamond/__tests__/PincodeCheck.test.tsx — 3 passed
src/components/diamond/__tests__/SpecTable.test.tsx — 2 passed
src/components/home/__tests__/HeroCarousel.test.tsx — 3 passed
src/components/home/__tests__/HomeMotion.test.tsx — 2 passed
src/components/home/__tests__/HomeSections.test.tsx — 2 passed
src/components/layout/__tests__/Header.test.tsx — 2 passed
src/components/layout/__tests__/layout.test.tsx — 1 passed
src/components/layout/__tests__/MiniCartDrawer.test.tsx — 3 passed
src/components/layout/__tests__/NewsletterForm.test.tsx — 2 passed
src/components/layout/__tests__/SearchBox.test.tsx — 3 passed
src/components/layout/__tests__/SimpleComponents.test.tsx — 2 passed
src/components/market/__tests__/MarketProvider.test.tsx — 2 passed
src/components/orders/__tests__/address-block.test.tsx — 2 passed
src/components/orders/__tests__/order-bits.test.tsx — 12 passed
src/components/orders/__tests__/order-bits-extra.test.tsx — 2 passed
src/components/orders/__tests__/order-detail.test.tsx — 5 passed
src/components/orders/__tests__/order-items.test.tsx — 3 passed
src/components/orders/__tests__/pay-now.test.tsx — 4 passed
src/components/orders/__tests__/return-request.test.tsx — 4 passed
src/components/product/__tests__/AddToCartButton.test.tsx — 2 passed
src/components/product/__tests__/Gallery.test.tsx — 2 passed
src/components/product/__tests__/Viewer360.test.tsx — 2 passed
src/components/ui/primitives.test.tsx — 7 passed
src/lib/api/account-endpoints.test.ts — 2 passed
src/lib/api/addresses.test.ts — 1 passed
src/lib/api/admin.test.ts — 3 passed
src/lib/api/contact-messages.test.ts — 3 passed
src/lib/api/orders.test.ts — 5 passed
src/lib/api/profile.test.ts — 1 passed
src/lib/api/support.test.ts — 4 passed
src/lib/auth.test.ts — 12 passed
src/lib/catalog/__tests__/catalog.test.tsx — 1 passed
src/lib/catalog/__tests__/parity.test.tsx — 1 passed
src/lib/catalog/__tests__/pdp.test.tsx — 4 passed
src/lib/local-store.test.ts — 6 passed
src/lib/market/address-validation.test.ts — 22 passed
src/lib/payments/razorpay.test.ts — 3 passed
src/lib/shop/cart.test.ts — 8 passed
src/lib/shop/wishlist.test.ts — 4 passed
src/lib/stores.test.ts — 3 passed
src/proxy.test.ts — 5 passed
src/utils/__tests__/address-validation.test.ts — 2 passed
src/utils/__tests__/auth-role.test.ts — 1 passed
src/utils/__tests__/badge.test.tsx — 2 passed
src/utils/__tests__/button.test.tsx — 2 passed
src/utils/__tests__/catalog-labels.test.ts — 3 passed
src/utils/__tests__/catalog-product.test.ts — 2 passed
src/utils/__tests__/catalog-query.test.ts — 4 passed
src/utils/__tests__/countries.test.ts — 2 passed
src/utils/__tests__/currency.test.ts — 2 passed
src/utils/__tests__/format.test.ts — 2 passed
src/utils/__tests__/locale.test.ts — 2 passed
src/utils/__tests__/rollout.test.ts — 2 passed
src/utils/__tests__/search-text.test.ts — 2 passed
src/utils/__tests__/site.test.ts — 2 passed
src/utils/__tests__/validators.test.ts — 2 passed
```

### Backend and full-stack result inventory

| Check | Recorded result | What it establishes |
|---|---|---|
| Backend `.\mvnw.cmd test` | 1 Spring application-context test passed | Application context starts; not controller/service/business coverage. |
| Backend/PostgreSQL health and Flyway | Health reported `UP`; schema validation found no pending migration | Local services were healthy at the time of the smoke check. |
| Temporary frontend homepage request | HTTP 200 | Homepage responded in the local smoke run. |
| Unauthenticated `/api/auth/me` request | HTTP 200 with `null` | Unauthenticated endpoint behavior in that local environment. |
| Full shopper journey / payment sandbox | Not run | No evidence for complete purchase, payment, or order lifecycle. |
| Browser E2E suite | Not configured/found | Vitest/jsdom does not substitute for real-browser coverage. |

The suite was broadened in stages:

1. Initial focused work exercised checkout/cart, account, address, auth,
   contact, catalog, admin APIs/workflows, and shared utilities.
2. All-source coverage was introduced as the comparison baseline. An earlier
   measured snapshot was 56% lines, 47.8% branches, and 49% functions.
3. Additional suites covered storefront routes, admin/account workflows,
   product/diamond UI, market behavior, layout, order flows, and utilities.
4. A full-source report later measured 75.7% branches and 76.4% functions.
   Further focused tests raised the current report to 80.8% and 80.4%.

Intermediate percentages are historical checkpoints, not current results.
Only the latest generated report should be used for a current coverage claim.

### Frontend checks beyond coverage

The recorded full-source runs passed all discovered Vitest suites. The most
recent engineering work also ran `npx tsc --noEmit` and `git diff --check`
successfully. `npm run lint` and `npm run build` are available project checks;
do not imply they were run for a change unless their output was observed.

Some tests emit jsdom/React warnings from Next-specific attributes or expected
mocked failures. They did not fail the latest test run; assess warnings when
touching the associated component rather than suppressing them broadly.

### Backend and full-stack checks

Backend checks are separate from the frontend Vitest suite. The recorded
backend command was run from `D:\backend\E-commerce\backend`:

```powershell
.\mvnw.cmd test
```

The recorded result was **1 Spring application-context test passed**. It is a
startup smoke test, not meaningful broad coverage of backend controllers,
services, or business workflows.

Prior local smoke-check notes record PostgreSQL/backend health as `UP`, Flyway
validation without a pending migration, a temporary frontend homepage response
of HTTP 200, and unauthenticated `/api/auth/me` returning HTTP 200 with `null`.
These checks did not verify a complete purchase, payment, or order lifecycle.
No configured browser E2E suite or live-backend integration suite was found
in the frontend test configuration. Do not treat jsdom tests as those checks.

## Current gaps and recommended continuation

The current coverage report identifies untested or low-coverage areas. Examples
from the latest report include the active diamond detail route, admin settings,
cookie notice, homepage, legacy shop route, product API helpers, checkout
success page, and several shared components. Use the current report rather than
this non-exhaustive list to select the next area.

Recommended sequence:

1. Pick a high-use active route/component from `TEST_REPORT.md`; confirm it is
   active in `src/app/` and understand its API/store dependencies.
2. Add focused tests for meaningful user-visible branches and failure states.
3. Run only the affected suite and `npm run typecheck`.
4. Run `npm run test:report -- --all` to verify the whole-source metric after a
   coverage batch; re-read the generated summary.
5. Run lint/build when appropriate to the change. Keep unit/component evidence
   distinct from backend integration and browser E2E evidence.

The recorded improvement plan is in
[TESTING_IMPROVEMENT_PLAN.md](./TESTING_IMPROVEMENT_PLAN.md). Longer-term
quality work includes isolated backend behavior tests and a small browser E2E
suite backed by a dedicated test database/payment sandbox. Do not point tests
at production data or use live payment credentials.

## Handoff rules for the next AI agent

- Read this handoff and the current `TEST_REPORT.md` before proposing testing
  work; report metrics from the generated report, not this historical prose.
- Preserve existing user/worktree changes. Do not reset or clean the repository
  to make tests pass.
- Do not silently convert errors into success-shaped empty data in tests or
  production code.
- Prefer a small number of behavior-focused tests over assertions that only
  restate constants or component internals.
- Avoid raising global coverage thresholds based only on a percentage target;
  first ensure the measure uses `--all` and the uncovered code is meaningful.
- Report exactly which commands ran and distinguish frontend unit/component,
  backend context/startup, live-service smoke, and E2E evidence.
