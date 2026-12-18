/** Storage buckets, limits and object paths. Object paths start with the workspace id. */

export const STORAGE_BUCKETS = {
  artifacts: "artifacts",
  library: "library",
  attachments: "attachments",
} as const;

export type StorageBucket = (typeof STORAGE_BUCKETS)[keyof typeof STORAGE_BUCKETS];

export const STORAGE_LIMITS: Record<StorageBucket, number> = {
  artifacts: 50 * 1024 * 1024,
  library: 10 * 1024 * 1024,
  attachments: 25 * 1024 * 1024,
};

export const LIBRARY_MIME_TYPES: readonly string[] = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/svg+xml",
  "application/json",
  "text/markdown",
  "text/plain",
];

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

function hasControlCharacter(value: string): boolean {
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    if (code < 32 || code === 127) return true;
  }
  return false;
}

function assertSegment(segment: string): string {
  const cleaned = segment.trim();
  if (
    cleaned.length === 0 ||
    cleaned.startsWith("/") ||
    cleaned.endsWith("/") ||
    cleaned.includes("..") ||
    cleaned.includes("\\") ||
    hasControlCharacter(cleaned)
  ) {
    throw new Error("Invalid storage path segment");
  }
  return cleaned;
}

/** Builds `<workspaceId>/<segments...>`. Throws on a malformed workspace id or segment. */
export function buildStoragePath(workspaceId: string, ...segments: string[]): string {
  const workspace = workspaceId.trim().toLowerCase();
  if (!UUID_PATTERN.test(workspace)) {
    throw new Error("A storage path needs the workspace id as its first folder");
  }
  if (segments.length === 0) {
    throw new Error("A storage path needs at least one segment after the workspace id");
  }
  return [workspace, ...segments.map(assertSegment)].join("/");
}

export function isWorkspaceStoragePath(path: string): boolean {
  const separator = path.indexOf("/");
  if (separator <= 0) return false;
  return UUID_PATTERN.test(path.slice(0, separator).toLowerCase());
}

export function artifactStoragePath(
  workspaceId: string,
  applicationId: string,
  fileName: string,
): string {
  return buildStoragePath(workspaceId, "artifacts", assertSegment(applicationId), fileName);
}

export function libraryStoragePath(workspaceId: string, itemId: string, fileName: string): string {
  return buildStoragePath(workspaceId, "library", assertSegment(itemId), fileName);
}

export function attachmentStoragePath(
  workspaceId: string,
  attachmentId: string,
  fileName: string,
): string {
  return buildStoragePath(workspaceId, "attachments", assertSegment(attachmentId), fileName);
}
