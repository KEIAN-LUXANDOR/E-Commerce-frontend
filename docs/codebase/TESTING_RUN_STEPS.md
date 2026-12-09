# Testing Run Steps

Run from the frontend root:

```powershell
npm run lint
npm run typecheck
npm run test:report -- --all
npm run build
```

**Observed on 30 Nov 2026:** full suite 233/233 passed across 61 files; lint,
typecheck, and production build passed. Whole-source coverage: 56% lines,
47.8% branches, 49% functions. Reports: `TEST_REPORT.md` and
`.test-report/coverage/index.html`.

Run backend tests from `D:\backend\E-commerce\backend`:

```powershell
.\mvnw.cmd test
```

**Observed:** 1/1 Spring context test passed. PostgreSQL was already running;
backend and database health were `UP`. Flyway validated schema version 28 and
reported no migration needed.

**Runtime smoke check:** started this frontend temporarily on port 3001;
homepage returned HTTP 200 and `/api/auth/me` returned HTTP 200 with `null`
(unauthenticated). Stopped the temporary frontend afterward. Port 3000 was
another app and left untouched.

These are unit/component checks and basic health/page checks, not a full
shopper transaction or end-to-end payment test. No business data was created.
