# E-commerce frontend

Next.js storefront using the documented Spring Boot product and category APIs.
It displays a clear empty state when the catalogue has no records.

## Local development

Use Node.js 24 with npm 11. The full toolchain requires Node 22.13+ on
22.x, 24.x or 26+. Run `npm ci --include=optional` from the repository root.
Keep optional dependencies enabled for the native SWC and Parcel binaries.
Run `npm run dev` for the storefront and local stand-in API, or
`npm run dev:frontend` if you already have a backend on port 8080.

## Languages

The storefront supports English, Spanish, French, German, Arabic, Simplified
Chinese, Japanese, Brazilian Portuguese and Italian. On a first visit, a
supported browser language is selected; an explicit URL locale and saved
`NEXT_LOCALE` preference take precedence. English keeps unprefixed URLs; other
locales use prefixes such as `/fr` or `/zh-CN`. Admin and API routes remain
unlocalized. Spanish, French, German and Arabic include the supplied customer
UI translations, and all customer-facing message keys are translated for
Simplified Chinese, Japanese, Brazilian Portuguese and Italian. Product names
and descriptions supplied by the catalogue API remain in their source
language. Legal and policy translations should receive native-speaker review
before being treated as authoritative.

## Azure Linux VM deployment

The GitHub Actions workflow in
[`.github/workflows/frontend-ci-cd.yml`](.github/workflows/frontend-ci-cd.yml)
runs CI for pushes and pull requests. A successful push to `main` also deploys
to the existing Azure Linux VM over SSH. Production deployment is to the VM
using PM2; the workflow does not deploy to Azure App Service.

Configure these GitHub Actions secrets:

| Secret | Purpose |
| --- | --- |
| `ENV_PRODUCTION` | Build-time environment file content. The workflow uses only `API_URL`, `NEXT_PUBLIC_USE_MOCK_API`, `NEXT_PUBLIC_SITE_URL`, and `NEXT_PUBLIC_WHATSAPP_NUMBER`. |
| `SERVER_HOST` | VM hostname or IP address |
| `SERVER_USER` | SSH deployment account |
| `SSH_KEY` | Private key for that account |
| `SSH_KNOWN_HOSTS` | The VM's verified SSH host-key entry, obtained and checked through a trusted channel |

`ENV_PRODUCTION` must be a repository or organization secret because the
`verify` job reads it. The SSH connection secrets can be repository secrets or
secrets in the workflow's `production` environment.

The workflow uses `.env.example` for non-production builds and only reads
`ENV_PRODUCTION` on pushes to `main`. The `.env.production` file itself is not
included in the uploaded release; the VM keeps its own copy and the deployment
script carries it forward.

The VM must already have a compatible Node.js version (24.x recommended),
npm, PM2, and the `keian-frontend` PM2 process configured. Node.js 24 and npm
11.6.2 match CI. The live app directory is `$HOME/keian-frontend`; its
`.env.production` must exist. Configure the PM2 process to run `npm run start`
from that directory on port `3000`, and configure PM2 startup persistence and
the VM's reverse proxy separately. The deployment script prepares the release,
installs production dependencies when the lockfile changes, switches versions,
restarts PM2, checks the local health endpoint, and restores the previous
version if the switch or health check fails. It does not bootstrap a new VM or
create the initial PM2 process.

`package-azure.ps1` is a separate ZIP-packaging utility and is not used by this
VM deployment workflow.

## Development

Run commands from the repository root:

```powershell
npm ci
npm run dev
```

Open <http://localhost:3000>. `npm run dev` starts the local mock API and
Next.js frontend. For frontend-only development against a separately managed
backend, use `npm run dev:frontend` and configure `API_URL`. The mock API can
also be started separately with `npm run dev:api`.

Other root commands: `npm run typecheck`, `npm run lint`, `npm test`,
`npm run build`, and `npm run start`.

For frontend setup and environment configuration, see
[`docs/FRONTEND_GUIDE.md`](docs/FRONTEND_GUIDE.md). For the API route inventory,
see [`docs/API-ROUTES.md`](docs/API-ROUTES.md).
