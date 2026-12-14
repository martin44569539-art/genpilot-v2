import type { NextConfig } from "next";

/**
 * Next reads .env.local only. Phase 1 keeps the app free of product features,
 * but the workspace packages are compiled from source, so they are listed in
 * `transpilePackages`.
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  transpilePackages: [
    "@genpilot/ui",
    "@genpilot/shared",
    "@genpilot/config",
    "@genpilot/types",
    "@genpilot/security",
  ],
};

export default nextConfig;
