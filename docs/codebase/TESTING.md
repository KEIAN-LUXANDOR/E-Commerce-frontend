# Testing Patterns

## Test Stack and Commands

- Test runner: Vitest 5 with React Testing Library and jsdom for component tests.
- Assertions and mocks: Vitest's `expect` and `vi`.
- Run all tests: `npm test`.
- Run component tests: `npm test -- src/components`.
- Generate a report and coverage for all source files: `npm run test:report -- --all`.
- Typecheck: `npm run typecheck`.
- Lint: `npm run lint`.
- Production build: `npm run build`.
- Coverage thresholds are not configured.

The report command writes `TEST_REPORT.md`, `.test-report/results.json`, and
`.test-report/coverage/index.html`. Without `--all`, coverage includes only
source files loaded by tests; use `--all` for an honest whole-`src` measure.

## Test Layout

`vitest.config.mts` includes `src/**/*.{test,spec}.{ts,tsx}` and uses the
`jsdom` environment. Tests are colocated with library modules or placed in
`__tests__` folders, including:

- `src/lib/*.test.ts`
- `src/lib/api/*.test.ts`
- `src/lib/catalog/__tests__/`
- `src/components/account/__tests__/`
- `src/components/address/__tests__/`
- `src/components/auth/__tests__/`
- `src/components/catalog/__tests__/`
- `src/components/admin/__tests__/`
- `src/components/checkout/__tests__/`
- `src/components/contact/__tests__/`
- `src/components/diamond/__tests__/`
- `src/components/layout/__tests__/`
- `src/components/orders/__tests__/`
- `src/components/ui/primitives.test.tsx`

## Scope and Isolation

| Scope | Present | Notes |
|---|---|---|
| Unit | Yes | Query, auth, and API helper tests |
| Component | Yes | React Testing Library tests run in jsdom |
| Integration with a live backend | `[TODO]` | No live-service test configuration was found |
| End-to-end browser tests | No configured runner found | `[TODO]` Decide whether E2E coverage is required |

`vitest.config.mts` defines a `@` alias to `src/`. `npm run typecheck` checks
the test files as TypeScript; Vitest separately executes them.

## Current Validation Snapshot

Latest measured snapshot (30 Nov 2026):

- `npm run test:report -- --all`: 61 test files and 233 tests passed.
- All-source coverage: 56% lines, 47.8% branches, and 49% functions.
- Admin API: 100% line and function coverage; 94.1% branches.
- Address validation: 100% line, branch, and function coverage.
- Added component coverage for cart view, address entry/book, login,
  registration, password recovery, contact form, profile editor, search box,
  diamond grade scales, catalog filters, pagination and listing state, admin
  diamond form, enquiries, and coupons.
- `src/lib/shop/cart.ts`: 87.2% lines; `CheckoutFlow.tsx`: 91.6% lines.
- `npm run lint`, `npm run typecheck`, and `npm run build`: passed.
- Backend `.\mvnw.cmd test`: 1 Spring context test passed; this is a startup
  smoke test, not broad backend behavior coverage.

These are point-in-time results, not a continuous CI guarantee. Rerun the
commands after changes. Largest remaining gaps include homepage and catalog
routes, and many other route/page modules; the all-source report lists
uncovered files and lines.

## Evidence

- `package.json`
- `vitest.config.mts`
- `tsconfig.json`
- `src/lib/api/account-endpoints.test.ts`
- `src/lib/api/orders.test.ts`
- `src/components/orders/__tests__/order-detail.test.tsx`
- `src/components/checkout/__tests__/checkout.test.tsx`
