import {
  LIBRARY_MIME_TYPES,
  STORAGE_BUCKETS,
  STORAGE_LIMITS,
  attachmentStoragePath,
  buildStoragePath,
  databaseFailure,
  isWorkspaceStoragePath,
  libraryStoragePath,
  type DatabaseResult,
} from "@genpilot/database";
import type { ServerSupabaseClient } from "@/lib/supabase/server";

export type LibraryFile = { name: string; size: number; updatedAt: string | null };

type StorageError = { message?: string; statusCode?: string | number };

function storageFailure(error: StorageError): DatabaseResult<never> {
  const status = String(error.statusCode ?? "");
  const text = (error.message ?? "").toLowerCase();
  if (status === "409" || text.includes("already exists") || text.includes("duplicate")) {
    return databaseFailure("conflict");
  }
  if (status === "400" || text.includes("mime type")) return databaseFailure("invalid");
  if (
    status === "403" ||
    text.includes("row-level security") ||
    text.includes("not authorized") ||
    text.includes("not allowed")
  ) {
    return databaseFailure("forbidden");
  }
  return databaseFailure("unknown");
}

function sizeOf(metadata: unknown): number {
  if (typeof metadata === "object" && metadata !== null && "size" in metadata) {
    const size = (metadata as { size?: unknown }).size;
    if (typeof size === "number") return size;
  }
  return 0;
}

/**
 * Uploads one file to the private `library` bucket under
 * `<workspaceId>/library/uploads/<fileName>`. It uses the session client, so
 * the storage policies decide whether the user may write there.
 */
export async function uploadLibraryFile(
  supabase: ServerSupabaseClient,
  input: { workspaceId: string; fileName: string; contentType: string; bytes: ArrayBuffer },
): Promise<DatabaseResult<{ path: string }>> {
  if (input.bytes.byteLength === 0 || input.bytes.byteLength > STORAGE_LIMITS.library) {
    return databaseFailure("invalid");
  }
  if (!LIBRARY_MIME_TYPES.includes(input.contentType)) return databaseFailure("invalid");

  let path: string;
  try {
    path = libraryStoragePath(input.workspaceId, "uploads", input.fileName);
  } catch {
    return databaseFailure("invalid");
  }

  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.library)
    .upload(path, input.bytes, { contentType: input.contentType, upsert: false });
  if (error) return storageFailure(error);

  return { ok: true, data: { path } };
}

export async function listLibraryFiles(
  supabase: ServerSupabaseClient,
  workspaceId: string,
): Promise<DatabaseResult<LibraryFile[]>> {
  let folder: string;
  try {
    folder = buildStoragePath(workspaceId, "library", "uploads");
  } catch {
    return databaseFailure("invalid");
  }

  const { data, error } = await supabase.storage.from(STORAGE_BUCKETS.library).list(folder, {
    limit: 50,
    sortBy: { column: "created_at", order: "desc" },
  });
  if (error) return storageFailure(error);

  type StorageListItem = {
    id: string | null;
    name: string;
    updated_at?: string | null;
    metadata?: unknown;
  };
  const items: StorageListItem[] = Array.isArray(data) ? data : [];
  const files = items
    .filter((item) => item.id !== null)
    .map((item) => ({
      name: item.name,
      size: sizeOf(item.metadata),
      updatedAt: item.updated_at ?? null,
    }));
  return { ok: true, data: files };
}

/** A short-lived signed URL for one private library object. */
export async function createLibraryDownloadUrl(
  supabase: ServerSupabaseClient,
  path: string,
  expiresInSeconds = 60,
): Promise<DatabaseResult<{ url: string }>> {
  const segments = path.split("/");
  if (!isWorkspaceStoragePath(path) || segments[1] !== "library" || path.includes("..")) {
    return databaseFailure("invalid");
  }

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.library)
    .createSignedUrl(path, expiresInSeconds);
  if (error || !data?.signedUrl) return storageFailure(error ?? {});
  return { ok: true, data: { url: data.signedUrl } };
}

/** Uploads one file to the private `attachments` bucket. */
export async function uploadAttachmentFile(
  supabase: ServerSupabaseClient,
  input: {
    workspaceId: string;
    attachmentId: string;
    fileName: string;
    contentType: string;
    bytes: ArrayBuffer;
  },
): Promise<DatabaseResult<{ path: string }>> {
  if (input.bytes.byteLength === 0 || input.bytes.byteLength > STORAGE_LIMITS.attachments) {
    return databaseFailure("invalid");
  }

  let path: string;
  try {
    path = attachmentStoragePath(input.workspaceId, input.attachmentId, input.fileName);
  } catch {
    return databaseFailure("invalid");
  }

  const { error } = await supabase.storage
    .from(STORAGE_BUCKETS.attachments)
    .upload(path, input.bytes, { contentType: input.contentType, upsert: false });
  if (error) return storageFailure(error);

  return { ok: true, data: { path } };
}

/** A short-lived signed URL for one private attachment object. */
export async function createAttachmentDownloadUrl(
  supabase: ServerSupabaseClient,
  path: string,
  expiresInSeconds = 60,
): Promise<DatabaseResult<{ url: string }>> {
  const segments = path.split("/");
  if (!isWorkspaceStoragePath(path) || segments[1] !== "attachments" || path.includes("..")) {
    return databaseFailure("invalid");
  }

  const { data, error } = await supabase.storage
    .from(STORAGE_BUCKETS.attachments)
    .createSignedUrl(path, expiresInSeconds);
  if (error || !data?.signedUrl) return storageFailure(error ?? {});
  return { ok: true, data: { url: data.signedUrl } };
}
