import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

function entry(path: string): string {
  return fileURLToPath(new URL(path, import.meta.url));
}

/**
 * Tests live in `tests/unit` and `tests/integration`.
 * Workspace packages are resolved through their public entries, the same way
 * the app imports them.
 */
export default defineConfig({
  resolve: {
    alias: {
      "next/cache": entry("./tests/helpers/next-cache.ts"),
      "@/": entry("./apps/web/src/"),
      "@genpilot/ui": entry("./packages/ui/src/index.ts"),
      "@genpilot/security": entry("./packages/security/src/index.ts"),
      "@genpilot/database": entry("./packages/database/src/index.ts"),
      "@genpilot/project-manager": entry("./packages/project-manager/src/index.ts"),
      "@genpilot/ai-engine": entry("./packages/ai-engine/src/index.ts"),
      "@genpilot/chat": entry("./packages/chat/src/index.ts"),
      "@genpilot/multimodal": entry("./packages/multimodal/src/index.ts"),
      "@genpilot/builder": entry("./packages/builder/src/index.ts"),
      "@genpilot/knowledge": entry("./packages/knowledge/src/index.ts"),
      "@genpilot/runtime": entry("./packages/runtime/src/index.ts"),
      "@genpilot/shared": entry("./packages/shared/src/index.ts"),
      "@genpilot/config": entry("./packages/config/src/index.ts"),
      "@genpilot/types": entry("./packages/types/src/index.ts"),
    },
  },
  test: {
    environment: "node",
    testTimeout: 20000,
    include: ["tests/**/*.test.ts"],
    reporters: ["default"],
  },
});
