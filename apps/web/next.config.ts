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
 * The workspace packages are compiled from source, so they are listed in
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
