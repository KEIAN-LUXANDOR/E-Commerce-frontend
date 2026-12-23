import { existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import type { NextConfig } from "next";
import createNextIntlPlugin from "next-intl/plugin";

const apiUrl = (
  process.env.API_INTERNAL_URL?.trim() ||
  process.env.API_URL?.trim() ||
  "http://localhost:8080"
).replace(/\/+$/, "");
const frontendRoot = dirname(fileURLToPath(import.meta.url));
const turbopackRoot = existsSync(join(frontendRoot, "node_modules", "next", "package.json"))
  ? frontendRoot
  : dirname(frontendRoot);

const nextConfig: NextConfig = {
  agentRules: false,
  allowedDevOrigins: ["127.0.0.1"],
  // Preserve the listener origin when the HTTPS proxy forwards to a loopback address.
  skipProxyUrlNormalize: true,
  async redirects() {
    return [
      {
        source: "/:path*",
        destination: "https://keianluxandor.in/:path*",
        permanent: true,
        has: [{ type: "host", value: "www.keianluxandor.in" }],
      },
      {
        source: "/store",
        destination: "/diamonds",
        permanent: true,
      },
    ];
  },
  async rewrites() {
    const useApiProxy =
      process.env.NEXT_PUBLIC_USE_MOCK_API === "false" ||
      (process.env.NODE_ENV === "development" && process.env.NEXT_PUBLIC_USE_MOCK_API !== "true");
    if (!useApiProxy) return [];
    return [
      { source: "/api/:path*", destination: `${apiUrl}/api/v1/:path*` },
      // Product photos served by Spring Boot (/images/**) load from the same address as the website
      { source: "/images/:path*", destination: `${apiUrl}/images/:path*` },
    ];
  },
  turbopack: {
    root: turbopackRoot,
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

const withNextIntl = createNextIntlPlugin("./src/i18n/request.ts");

export default withNextIntl(nextConfig);
