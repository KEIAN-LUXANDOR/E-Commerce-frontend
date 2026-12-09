# Vitest Unit Test Report

- Generated: 2026-11-26T05:14:12.205Z
- Framework: Vitest + React Testing Library (jsdom)
- Command: `npm run coverage -- --reporter=json --outputFile=<temporary-file> --coverage.reporter=json-summary --coverage.reporter=text`
- Result: **PASS**

## Test summary

- Test files: **16**
- Test suites: **37/37 passed**
- Tests: **44 passed, 0 failed, 0 skipped/pending**

## Coverage summary

| Metric | Coverage |
|---|---:|
| Statements | 53.81% (402/747) |
| Branches | 48.95% (257/525) |
| Functions | 42.78% (86/201) |
| Lines | 57.81% (370/640) |

## Test suites

| Test file | Passed | Failed | Skipped/pending |
|---|---:|---:|---:|
| src/proxy.test.ts | 5 | 0 | 0 |
| src/lib/auth.test.ts | 12 | 0 | 0 |
| src/lib/api/account-endpoints.test.ts | 2 | 0 | 0 |
| src/lib/api/addresses.test.ts | 1 | 0 | 0 |
| src/lib/api/contact-messages.test.ts | 3 | 0 | 0 |
| src/lib/api/orders.test.ts | 2 | 0 | 0 |
| src/lib/api/profile.test.ts | 1 | 0 | 0 |
| src/components/ui/primitives.test.tsx | 7 | 0 | 0 |
| src/components/account/__tests__/account.test.tsx | 1 | 0 | 0 |
| src/components/admin/__tests__/admin.test.tsx | 2 | 0 | 0 |
| src/components/checkout/__tests__/checkout.test.tsx | 1 | 0 | 0 |
| src/components/layout/__tests__/layout.test.tsx | 1 | 0 | 0 |
| src/lib/catalog/__tests__/catalog.test.tsx | 1 | 0 | 0 |
| src/lib/catalog/__tests__/parity.test.tsx | 1 | 0 | 0 |
| src/lib/catalog/__tests__/pdp.test.tsx | 1 | 0 | 0 |
| src/app/api/auth/me/route.test.ts | 3 | 0 | 0 |

## File coverage

| Source file | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|
| src/proxy.ts | 66.66% (22/33) | 70.37% (19/27) | 100% (2/2) | 66.66% (22/33) |
| src/app/api/auth/me/route.ts | 100% (11/11) | 80% (8/10) | 100% (1/1) | 100% (10/10) |
| src/components/admin/AdminBits.tsx | 29.72% (11/37) | 10.71% (3/28) | 18.75% (3/16) | 35.48% (11/31) |
| src/components/admin/AdminShell.tsx | 31.91% (15/47) | 15.21% (7/46) | 7.69% (1/13) | 35.71% (15/42) |
| src/components/admin/DiamondList.tsx | 37.5% (6/16) | 30.43% (7/23) | 11.11% (1/9) | 54.54% (6/11) |
| src/components/ui/badge.tsx | 38.46% (5/13) | 29.41% (5/17) | 100% (1/1) | 38.46% (5/13) |
| src/components/ui/button.tsx | 100% (8/8) | 81.81% (9/11) | 100% (1/1) | 100% (8/8) |
| src/config/features.ts | 38.88% (7/18) | 25% (2/8) | 60% (3/5) | 42.85% (6/14) |
| src/lib/format.ts | 7.14% (1/14) | 0% (0/6) | 0% (0/6) | 8.33% (1/12) |
| src/lib/utils.ts | 100% (1/1) | 100% (0/0) | 100% (1/1) | 100% (1/1) |
| src/lib/validators.ts | 72.97% (27/37) | 75% (27/36) | 83.33% (5/6) | 84.61% (22/26) |
| src/lib/api/account.ts | 100% (1/1) | 100% (0/0) | 100% (1/1) | 100% (1/1) |
| src/lib/api/addresses.ts | 100% (12/12) | 100% (0/0) | 100% (6/6) | 100% (12/12) |
| src/lib/api/admin.ts | 20% (16/80) | 52.94% (9/17) | 14.7% (5/34) | 19.23% (15/78) |
| src/lib/api/auth.ts | 53.33% (8/15) | 50% (2/4) | 62.5% (5/8) | 53.33% (8/15) |
| src/lib/api/cart.ts | 55.55% (5/9) | 100% (0/0) | 66.66% (4/6) | 55.55% (5/9) |
| src/lib/api/client.ts | 90.54% (67/74) | 81.91% (77/94) | 88.88% (8/9) | 94.02% (63/67) |
| src/lib/api/config.ts | 100% (4/4) | 100% (2/2) | 100% (0/0) | 100% (4/4) |
| src/lib/api/orders.ts | 45.45% (10/22) | 60% (6/10) | 45.45% (5/11) | 42.85% (9/21) |
| src/lib/api/profile.ts | 100% (2/2) | 100% (0/0) | 100% (2/2) | 100% (2/2) |
| src/lib/api/support.ts | 6.25% (1/16) | 0% (0/5) | 25% (1/4) | 6.66% (1/15) |
| src/lib/api/wishlist.ts | 100% (4/4) | 100% (0/0) | 100% (4/4) | 100% (4/4) |
| src/lib/catalog/labels.ts | 47.82% (22/46) | 16.66% (2/12) | 28.57% (4/14) | 59.37% (19/32) |
| src/lib/catalog/product.ts | 26.41% (14/53) | 18.6% (8/43) | 25% (4/16) | 30.76% (12/39) |
| src/lib/catalog/query.ts | 78.12% (100/128) | 59.04% (62/105) | 88.23% (15/17) | 89.58% (86/96) |
| src/lib/market/countries.ts | 50% (10/20) | 0% (0/9) | 40% (2/5) | 50% (10/20) |
| src/lib/market/currency.ts | 0% (0/14) | 0% (0/10) | 0% (0/2) | 0% (0/12) |
| src/lib/types/auth.ts | 100% (1/1) | 100% (2/2) | 100% (1/1) | 100% (1/1) |
| src/lib/types/order.ts | 100% (2/2) | 100% (0/0) | 100% (0/0) | 100% (2/2) |
| src/lib/types/product.ts | 100% (9/9) | 100% (0/0) | 100% (0/0) | 100% (9/9) |

All tests passed; no failure details to report.
