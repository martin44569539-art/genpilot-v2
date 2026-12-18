import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import type { NextConfig } from "next";

const repositoryRoot = resolve(process.cwd(), "../..");

/**
 * The repository keeps one `.env.local` at the root, but `next dev` and
 * `next start` run inside `apps/web`. Next only reads env files next to the app,
 * so load the root file here before the app reads `process.env`. Values that
 * are already set win, and an empty value counts as unset.
 */
function loadRootEnvironment(): void {
  for (const name of [".env", ".env.local"]) {
    let text: string;
    try {
      text = readFileSync(resolve(repositoryRoot, name), "utf8");
    } catch {
      continue;
    }

    for (const rawLine of text.split(/\r?\n/)) {
      const line = rawLine.trim();
      if (!line || line.startsWith("#")) continue;

      const separator = line.indexOf("=");
      if (separator < 1) continue;

      const key = line.slice(0, separator).trim();
      if (process.env[key]) continue;

      let value = line.slice(separator + 1).trim();
      const quoted =
        (value.startsWith('"') && value.endsWith('"')) ||
        (value.startsWith("'") && value.endsWith("'"));
      if (quoted) value = value.slice(1, -1);
      if (value) process.env[key] = value;
    }
  }
}

loadRootEnvironment();

/**
 * Hosts of the preview proxies in development. Server Actions compare the
 * `Origin` host with `Host`, so a page served through a proxy is rejected
 * unless its host is listed. Set `SERVER_ACTIONS_ALLOWED_ORIGINS` (comma
 * separated) to use other hosts. Production never gets these defaults.
 */
function readAllowedOrigins(): string[] {
  const configured = (process.env.SERVER_ACTIONS_ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((host) => host.trim())
    .filter((host) => host.length > 0);

  if (configured.length > 0) return configured;
  if (process.env.NODE_ENV === "production") return [];

  return ["*.freebuff.site", "*.agent37.app"];
}

const allowedOrigins = readAllowedOrigins();

/**
 * The workspace packages are compiled from source, so they are listed in
 * `transpilePackages`.
 */
const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  allowedDevOrigins: allowedOrigins,
  experimental: {
    serverActions: { allowedOrigins, bodySizeLimit: "10mb" },
  },
  transpilePackages: [
    "@genpilot/ui",
    "@genpilot/shared",
    "@genpilot/config",
    "@genpilot/types",
    "@genpilot/security",
    "@genpilot/database",
    "@genpilot/project-manager",
    "@genpilot/ai-engine",
    "@genpilot/chat",
  ],
};

export default nextConfig;
