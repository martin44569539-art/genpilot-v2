#!/usr/bin/env node
/**
 * Keeps credentials out of the repository and out of the browser.
 *
 * - A secret-looking name is never prefixed with NEXT_PUBLIC_.
 * - No literal that looks like a Supabase or JWT key is committed.
 * - A client component never reads a server-only variable.
 *
 * The rules are documented in docs/architecture/security.md.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

const sourceExtensions = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cts", ".mts"];

const skippedDirectories = new Set([
  "node_modules",
  ".next",
  "dist",
  "build",
  "coverage",
  ".git",
  "supabase/.temp",
]);

const publicSecretPattern =
  /NEXT_PUBLIC_[A-Z0-9_]*(?:SECRET|SERVICE_ROLE|PRIVATE_KEY|PASSWORD|API_KEY)/g;

const jwtPattern = /eyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{10,}/g;

const serverOnlyNames = ["SUPABASE_SERVICE_ROLE_KEY", "SUPABASE_JWT_SECRET"];

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (entry.name.startsWith(".") && entry.name !== ".github") continue;
    const path = join(dir, entry.name);
    const rel = relative(root, path).split(sep).join("/");
    if (skippedDirectories.has(entry.name) || skippedDirectories.has(rel)) continue;
    if (entry.isDirectory()) walk(path, files);
    else if (sourceExtensions.some((ext) => entry.name.endsWith(ext))) files.push(path);
  }
  return files;
}

const roots = ["apps", "packages", "services", "tests", "scripts"].map((name) => join(root, name));
const files = roots.filter(Boolean).flatMap((dir) => {
  try {
    return walk(dir);
  } catch {
    return [];
  }
});

const errors = [];

/** A line may opt out with `secret-check: allow`, for a fake value in a test. */
function isAllowedLine(source, index) {
  const start = source.lastIndexOf("\n", index) + 1;
  const end = source.indexOf("\n", index);
  const line = source.slice(start, end === -1 ? undefined : end);
  return line.includes("secret-check: allow");
}

for (const file of files) {
  const rel = relative(root, file).split(sep).join("/");
  const source = readFileSync(file, "utf8");
  const isClientModule = /^\s*["']use client["']/m.test(source);

  for (const match of source.matchAll(publicSecretPattern)) {
    if (isAllowedLine(source, match.index ?? 0)) continue;
    errors.push(`${rel}: ${match[0]} is a secret with a public prefix`);
  }

  for (const match of source.matchAll(jwtPattern)) {
    if (isAllowedLine(source, match.index ?? 0)) continue;
    errors.push(`${rel}: a key-like literal is committed (${match[0].slice(0, 12)}...)`);
  }

  if (isClientModule) {
    for (const name of serverOnlyNames) {
      if (source.includes(name)) {
        errors.push(`${rel}: a client component reads ${name}`);
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`Secret check failed: ${errors.length} problem(s).`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(`Secret check passed: ${files.length} files scanned.`);
