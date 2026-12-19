#!/usr/bin/env node
/**
 * Validates workspace import boundaries.
 *
 * - Fails on an import that the module graph forbids.
 * - Fails on a relative import that leaves the importing module.
 * - Fails on a dependency cycle between modules.
 *
 * The graph and its reasons are documented in
 * docs/architecture/dependency-rules.md. Keep both in sync.
 */
import { readdirSync, readFileSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");

/** Module id -> path prefix, relative to the repository root. */
const moduleRoots = new Map();

function registerModules() {
  for (const name of listDirs("apps")) moduleRoots.set(`app:${name}`, `apps/${name}`);
  for (const name of listDirs("packages")) moduleRoots.set(`pkg:${name}`, `packages/${name}`);
  for (const name of listDirs("services")) moduleRoots.set(`svc:${name}`, `services/${name}`);
}

function listDirs(group) {
  try {
    return readdirSync(join(root, group), { withFileTypes: true })
      .filter((entry) => entry.isDirectory() && !entry.name.startsWith("."))
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

/**
 * Allowed edges. Read as "from may import to".
 * `types` imports nothing, so it appears only as a target.
 */
const allowedEdges = {
  "app:web": [
    "pkg:builder",
    "pkg:ui",
    "pkg:shared",
    "pkg:config",
    "pkg:types",
    "pkg:security",
    "pkg:database",
    "pkg:project-manager",
    "pkg:ai-engine",
    "pkg:chat",
    "pkg:multimodal",
    "pkg:knowledge",
    "pkg:runtime",
  ],
  "pkg:project-manager": ["pkg:database", "pkg:shared"],
  "pkg:ai-engine": ["pkg:config", "pkg:shared", "pkg:types", "pkg:security"],
  "pkg:chat": ["pkg:database", "pkg:ai-engine", "pkg:shared", "pkg:types"],
  "pkg:multimodal": ["pkg:ai-engine", "pkg:shared", "pkg:types", "pkg:config"],
  "pkg:knowledge": ["pkg:database", "pkg:shared", "pkg:types"],
  "pkg:runtime": [
    "pkg:database",
    "pkg:project-manager",
    "pkg:ai-engine",
    "pkg:chat",
    "pkg:knowledge",
    "pkg:security",
    "pkg:shared",
    "pkg:types",
    "pkg:config",
    "pkg:builder",
  ],
  "pkg:builder": [
    "pkg:database",
    "pkg:project-manager",
    "pkg:ai-engine",
    "pkg:shared",
    "pkg:types",
  ],
  "pkg:security": [],
  "pkg:database": [],
  "pkg:ui": ["pkg:shared", "pkg:types"],
  "pkg:shared": ["pkg:types"],
  "pkg:config": ["pkg:types"],
  "pkg:types": [],
};

function isAllowed(from, to) {
  if (from === to) return true;
  if (from.startsWith("svc:")) {
    return to.startsWith("pkg:") && ["pkg:shared", "pkg:config", "pkg:types"].includes(to);
  }
  return (allowedEdges[from] ?? []).includes(to);
}

const sourceExtensions = [".ts", ".tsx", ".mts", ".cts", ".js", ".jsx", ".mjs"];

function walk(dir, files = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    if (["node_modules", ".next", "dist", "coverage", ".git"].includes(entry.name)) continue;
    const path = join(dir, entry.name);
    if (entry.isDirectory()) walk(path, files);
    else if (sourceExtensions.some((ext) => entry.name.endsWith(ext))) files.push(path);
  }
  return files;
}

function moduleOf(absolutePath) {
  const rel = relative(root, absolutePath).split(sep).join("/");
  for (const [id, prefix] of moduleRoots) {
    if (rel === prefix || rel.startsWith(`${prefix}/`)) return id;
  }
  return null;
}

/**
 * Maps an import to the module that owns it. A package subpath is allowed when
 * the package exports it (for example `@genpilot/ui/styles.css`), but a path
 * into `src` or `dist` is not.
 */
function moduleForPackageName(specifier) {
  const match = /^@genpilot\/([a-z0-9-]+)(?:\/(.+))?$/.exec(specifier);
  if (!match) return null;
  const name = match[1];
  const subpath = match[2];
  const id = `pkg:${name}`;
  if (!moduleRoots.has(id)) return null;
  if (subpath && (subpath.startsWith("src/") || subpath.startsWith("dist/"))) {
    errors.push(`${specifier} reaches into the package internals. Use its public entry.`);
  }
  return id;
}

const importPattern =
  /(?:^|[^\w$.])(?:import|export)\s+(?:type\s+)?(?:[^"'`;]*?\s*from\s*)?["']([^"']+)["']/gm;

function importsOf(source) {
  const found = [];
  for (const match of source.matchAll(importPattern)) {
    const specifier = match[1];
    const index = match.index ?? 0;
    const line = source.slice(0, index).split("\n").length;
    found.push({ specifier, line });
  }
  return found;
}

const errors = [];
const edges = new Set();

function checkFile(absolutePath) {
  const from = moduleOf(absolutePath);
  if (!from) return;
  const source = readFileSync(absolutePath, "utf8");
  const rel = relative(root, absolutePath).split(sep).join("/");

  for (const { specifier, line } of importsOf(source)) {
    // Framework packages, node builtins and CSS stay out of the graph.
    if (
      !specifier.startsWith(".") &&
      !specifier.startsWith("@genpilot/") &&
      !specifier.startsWith("@/") &&
      !specifier.startsWith("@app/")
    ) {
      continue;
    }

    let to = null;

    if (specifier.startsWith(".")) {
      const target = resolve(dirname(absolutePath), specifier);
      to = moduleOf(target);
      if (!to) {
        errors.push(`${rel}:${line} imports ${specifier}, which leaves every module`);
        continue;
      }
      if (to !== from) {
        errors.push(`${rel}:${line} uses a relative import to reach ${to}. Use the package name.`);
      }
      continue;
    }

    if (specifier.startsWith("@/") || specifier.startsWith("@app/")) {
      to = "app:web";
    } else {
      to = moduleForPackageName(specifier);
      if (!to && specifier.startsWith("@genpilot/")) {
        errors.push(`${rel}:${line} imports ${specifier}, which is not a workspace package`);
        continue;
      }
    }

    if (!to || to === from) continue;
    if (!isAllowed(from, to)) {
      errors.push(`${rel}:${line} imports ${to}, which ${from} may not import`);
      continue;
    }
    edges.add(`${from}|${to}`);
  }
}

function findCycle() {
  const graph = new Map();
  for (const id of moduleRoots.keys()) graph.set(id, []);
  for (const edge of edges) {
    const [from, to] = edge.split("|");
    graph.get(from)?.push(to);
  }

  const state = new Map();
  const stack = [];

  function visit(id) {
    const status = state.get(id);
    if (status === "done") return null;
    if (status === "open") {
      const start = stack.indexOf(id);
      return [...stack.slice(start), id];
    }
    state.set(id, "open");
    stack.push(id);
    for (const next of graph.get(id) ?? []) {
      const cycle = visit(next);
      if (cycle) return cycle;
    }
    stack.pop();
    state.set(id, "done");
    return null;
  }

  for (const id of graph.keys()) {
    const cycle = visit(id);
    if (cycle) return cycle;
  }
  return null;
}

registerModules();

const files = [
  ...listDirs("apps").flatMap((name) => walk(join(root, "apps", name))),
  ...listDirs("packages").flatMap((name) => walk(join(root, "packages", name))),
  ...listDirs("services").flatMap((name) => walk(join(root, "services", name))),
];

for (const file of files) checkFile(file);

const cycle = findCycle();
if (cycle) {
  errors.push(`Dependency cycle: ${cycle.join(" -> ")}`);
}

if (errors.length > 0) {
  console.error(`Dependency check failed: ${errors.length} problem(s).`);
  for (const error of errors) console.error(`  - ${error}`);
  process.exit(1);
}

console.log(
  `Dependency check passed: ${files.length} files, ${moduleRoots.size} modules, ${edges.size} allowed edges, no cycles.`,
);
