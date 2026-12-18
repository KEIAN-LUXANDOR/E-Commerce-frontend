# Why the December 18 frontend deployment worked

The successful main run [50236948489](https://github.com/KEIAN-LUXANDOR/E-Commerce-frontend/actions/runs/50236948489) deployed 7b132a1. Its files match 11d0144. Despite the Google tag commit title, it also fixed the production build and VM checks.

Next.js records /api and /images destinations in .next/routes-manifest.json at build time. The earlier frontend-redesign branch took API_URL from the build environment. Later builds preferred API_INTERNAL_URL. Neither checked the compiled destination. In [failed run 50062243385](https://github.com/KEIAN-LUXANDOR/E-Commerce-frontend/actions/runs/50062243385), the seller proxy tried http://backend:8080 and failed DNS resolution. PM2 runs outside the Docker network. Changing the VM environment after building could not repair that manifest. The failure is confirmed for that run, not every redesign revision.

The current workflow forces real API mode and builds against http://127.0.0.1:8080, the port published by the backend container on the same VM. CI and the VM check the compiled API destination before release. The runtime also uses loopback. Preserve these checks while both services share the VM. If either service moves, update the build, runtime and validation together.

When checking production, expect HTTP 200 for /api/products?size=1 and /api/auth/csrf, 200 for /seller/login and 401 for /api/seller/me without a session. A working homepage alone does not verify API connectivity.
