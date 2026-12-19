#!/usr/bin/env node
/**
 * Validates the Phase 1 repository layout.
 * Exits non-zero when a required path is missing.
 */
import { existsSync, statSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const requiredDirectories = [
  "apps/web",
  "apps/web/src/components",
  "apps/web/src/features",
  "apps/web/src/styles",
  "apps/web/src/features/data",
  "apps/web/src/features/dashboard",
  "apps/web/src/features/projects",
  "apps/web/src/features/library",
  "apps/web/src/features/workspace",
  "packages/ui",
  "packages/ui/src/components",
  "packages/ui/src/primitives",
  "packages/ui/src/forms",
  "packages/ui/src/feedback",
  "packages/ui/src/layout",
  "packages/ui/src/tokens",
  "packages/security",
  "packages/security/authentication",
  "packages/security/authorization",
  "packages/security/sessions",
  "packages/security/permissions",
  "packages/security/validation",
  "packages/security/secrets",
  "packages/security/audit",
  "apps/web/app/(auth)",
  "apps/web/app/api/v1",
  "packages/database",
  "packages/database/schema",
  "packages/database/migrations",
  "packages/database/repositories",
  "packages/database/types",
  "packages/database/policies",
  "packages/database/storage",
  "packages/project-manager",
  "packages/project-manager/projects",
  "packages/project-manager/applications",
  "packages/project-manager/workspace",
  "packages/ai-engine",
  "packages/ai-engine/core",
  "packages/ai-engine/providers",
  "packages/ai-engine/registry",
  "packages/ai-engine/model-catalog",
  "packages/ai-engine/model-selector",
  "packages/ai-engine/preferences",
  "packages/ai-engine/prompts",
  "packages/ai-engine/orchestration",
  "packages/chat",
  "packages/chat/src",
  "packages/chat/chat",
  "packages/chat/conversations",
  "packages/chat/messages",
  "packages/chat/context",
  "packages/chat/provider-adapters",
  "packages/multimodal",
  "packages/multimodal/src",
  "packages/runtime",
  "packages/runtime/src",
  "packages/shared",
  "packages/config",
  "packages/types",
  "services",
  "supabase",
  "supabase/migrations",
  "supabase/seed",
  "tests",
  "tests/unit",
  "tests/integration",
  "docs",
  "docs/architecture",
  "docs/architecture/decisions",
  "scripts",
  ".github/workflows",
];

const requiredFiles = [
  "package.json",
  "pnpm-workspace.yaml",
  "tsconfig.base.json",
  ".gitignore",
  ".env.example",
  "AGENTS.md",
  "README.md",
  "apps/web/package.json",
  "apps/web/next.config.ts",
  "apps/web/tsconfig.json",
  "packages/security/src/index.ts",
  "packages/security/authentication/types.ts",
  "packages/security/authorization/authorize.ts",
  "packages/security/sessions/guard.ts",
  "packages/security/permissions/roles.ts",
  "packages/security/validation/input.ts",
  "packages/security/secrets/env.ts",
  "packages/security/audit/audit.ts",
  "apps/web/proxy.ts",
  "scripts/check-secrets.mjs",
  "packages/ui/src/index.ts",
  "packages/ui/src/styles.css",
  "packages/ui/src/tokens/theme.css",
  "apps/web/src/styles/globals.css",
  "packages/database/src/index.ts",
  "packages/project-manager/package.json",
  "packages/project-manager/src/index.ts",
  "packages/ai-engine/package.json",
  "packages/ai-engine/src/index.ts",
  "packages/chat/package.json",
  "packages/chat/src/index.ts",
  "packages/project-manager/projects/project-manager.ts",
  "packages/project-manager/applications/application-manager.ts",
  "packages/project-manager/workspace/workspace-manager.ts",
  "packages/database/package.json",
  "packages/database/schema/tables.ts",
  "packages/database/schema/relations.ts",
  "packages/database/policies/policy-matrix.ts",
  "packages/database/migrations/manifest.ts",
  "packages/database/storage/storage.ts",
  "packages/database/repositories/client.ts",
  "packages/database/repositories/errors.ts",
  "packages/database/types/entities.ts",
  "supabase/migrations/20261215000001_identity.sql",
  "supabase/migrations/20261215000014_chat_state.sql",
  "supabase/seed/seed.sql",
  "docs/architecture/database.md",
  "docs/architecture/decisions/0006-database-package-and-migrations.md",
  "docs/architecture/decisions/0008-project-manager-package.md",
  "docs/architecture/decisions/0011-chat-package.md",
  "docs/architecture/chat.md",
  "docs/architecture/project-management.md",
  "packages/shared/src/index.ts",
  "packages/config/src/index.ts",
  "packages/types/src/index.ts",
  ".github/workflows/lint.yml",
  ".github/workflows/typecheck.yml",
  ".github/workflows/test.yml",
  ".github/workflows/build.yml",
  ".prettierrc.json",
  ".prettierignore",
  "vitest.config.ts",
  "tsconfig.tests.json",
  "scripts/check-dependencies.mjs",
  "docs/architecture/system-overview.md",
  "docs/architecture/module-boundaries.md",
  "docs/architecture/dependency-rules.md",
  "docs/architecture/data-flow.md",
  "docs/architecture/api-conventions.md",
  "docs/architecture/decisions/README.md",
  "docs/architecture/security.md",
  "docs/architecture/decisions/0005-security-package.md",
];

const missing = [];

for (const dir of requiredDirectories) {
  const path = join(root, dir);
  if (!existsSync(path) || !statSync(path).isDirectory()) missing.push(`${dir}/`);
}

for (const file of requiredFiles) {
  const path = join(root, file);
  if (!existsSync(path) || !statSync(path).isFile()) missing.push(file);
}

if (missing.length > 0) {
  console.error("Structure check failed. Missing paths:");
  for (const path of missing) console.error(`  - ${path}`);
  process.exit(1);
}

console.log(
  `Structure check passed: ${requiredDirectories.length} directories, ${requiredFiles.length} files.`,
);
