# Testing Improvement Plan

## Current Baseline

Measured on 30 Nov 2026 after additional auth, address, contact, cart-view,
catalog filter/search/listing-state, profile, admin diamond, enquiries, and
coupon tests:

- Frontend: 61 Vitest files, 233 tests passing.
- Whole-`src` coverage: 56% lines, 47.8% branches, 49% functions.
- Order API: 100% line and function coverage, 90% branch coverage.
- Support API: 100% line, branch, and function coverage.
- Admin API: 100% lines/functions and 94.1% branches.
- Address validation: 100% lines, branches, and functions.
- Cart store: 87.2% line and 61.8% branch coverage.
- `CheckoutFlow.tsx`: 91.6% line and 74.6% branch coverage.
- Remaining gaps include homepage and catalog route components, and many
  pages. See `TEST_REPORT.md` for the file-level uncovered lines.
- Backend: one Spring application-context test. It verifies startup, not
  controller or business behavior.
- No browser end-to-end suite or coverage thresholds are configured.

Use the all-source report for comparisons; the default report only counts files
loaded by tests:

```powershell
npm run test:report -- --all
```

It updates `TEST_REPORT.md` and `.test-report/coverage/index.html`.

## Prioritized Work

### Completed: cart and checkout behavior

Added tests around `src/components/checkout/` and `src/lib/shop/cart.ts` for:

- Empty, populated, loading, and failed cart states.
- Guest-cart migration, retry, and removal of failed items.
- Checkout eligibility, address selection, order creation, and payment failure.

The cart store and checkout flow exceed the initial 70% line-coverage target.
Keep improving untested branches while addressing the next gaps.

### Completed: admin APIs and address validation

Added tests for `src/lib/api/admin.ts` and
`src/lib/market/address-validation.ts`:

- Verify endpoint, method, payload, CSRF behavior, and error propagation for
  admin operations.
- Cover valid and invalid postal codes, supported countries, optional fields,
  and normalization.
- Add component tests for admin loading, empty, error, and permission states.

Both modules now exceed the initial 70% line-coverage target; address
validation has full branch coverage, and admin API branches are 94.1% covered.

### Completed: shopper, account, and admin workflows

Added focused component tests for cart view, address entry and address book,
login and registration, password recovery, contact submission, profile editing,
search suggestions, diamond grade scales, catalog filters, pagination and
listing state, admin diamond creation/editing, enquiries, and coupons. These
cover primary user flows and important validation/API error states. The filter
panel has 75.8% line coverage; remaining untested modules include homepage
components and catalog routes.

### 1. Cover remaining high-use components

Prioritize homepage/catalog route components and remaining account modules.
Test accessible user actions and visible loading, empty, validation, success,
and failure states.

### 2. Add isolated backend behavior tests

Keep backend tests independent from the persistent local `shop` database.
Configure a dedicated test profile/database first; use Testcontainers if
available in the project's build environment. Then add focused service and
controller tests for authentication, catalog, cart, and order behavior.

**Exit check:** Tests can run repeatedly without changing local or production
data, and verify representative success and failure responses—not just context
startup.

### 3. Add a small end-to-end shopper suite

Once unit and component coverage is stronger, add browser tests for:

1. Browse a product and add it to the cart.
2. Recover a guest cart after sign-in.
3. Submit checkout using a test address and payment sandbox/mock.
4. View the resulting order and handle an API failure.

Run these against an isolated backend/test database, never live payment
credentials or production data.

### 4. Raise quality gates gradually

- Keep lint, typecheck, all unit/component tests, and production build green.
- After checkout/cart coverage improves, introduce a modest all-source line
  coverage floor (for example 25%), then raise it in measured stages.
- Add per-module thresholds for critical modules before imposing a high global
  threshold. Do not treat coverage percentage as a substitute for meaningful
  assertions.
- Review the Vitest jsdom startup warning with a before/after benchmark before
  changing the worker pool or isolation settings.

## Repeatable Verification

Run from the frontend root:

```powershell
npm run lint
npm run typecheck
npm run test:report -- --all
npm run build
```

Run from `D:\backend\E-commerce\backend`:

```powershell
.\mvnw.cmd test
```

Check backend and database health separately during a local full-stack smoke
test. The current backend test connects to the configured PostgreSQL database;
do not use that persistent database as a fixture for tests that insert,
update, or delete business data.
