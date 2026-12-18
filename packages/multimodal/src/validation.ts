import type { AttachmentKind, ValidationResult } from "./types";

const MAX_FILE_SIZE_BYTES = 25 * 1024 * 1024;

const ALLOWED_MIME_TYPES: Readonly<Record<string, AttachmentKind>> = {
  "application/pdf": "document",
  "text/plain": "document",
  "text/markdown": "document",
  "text/csv": "document",
  "application/json": "document",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document": "document",
  "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": "document",
  "application/msword": "document",
  "application/vnd.ms-excel": "document",
  "image/png": "image",
  "image/jpeg": "image",
  "image/webp": "image",
  "image/svg+xml": "image",
  "audio/mpeg": "audio",
  "audio/wav": "audio",
  "audio/webm": "audio",
  "audio/ogg": "audio",
};

const EXTENSION_TO_MIME: Readonly<Record<string, string>> = {
  pdf: "application/pdf",
  txt: "text/plain",
  md: "text/markdown",
  markdown: "text/markdown",
  csv: "text/csv",
  json: "application/json",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  doc: "application/msword",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  xls: "application/vnd.ms-excel",
  png: "image/png",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  webp: "image/webp",
  svg: "image/svg+xml",
  mp3: "audio/mpeg",
  wav: "audio/wav",
  webm: "audio/webm",
  ogg: "audio/ogg",
};

export function extensionFromFileName(fileName: string): string {
  const parts = fileName.toLowerCase().split(".");
  return parts.length > 1 ? (parts.pop() ?? "") : "";
}

export function guessMimeType(fileName: string, provided?: string): string {
  if (provided && provided.trim().length > 0) return provided.trim().toLowerCase();
  const ext = extensionFromFileName(fileName);
  return EXTENSION_TO_MIME[ext] ?? "application/octet-stream";
}

export function kindFromMimeType(mimeType: string): AttachmentKind {
  return ALLOWED_MIME_TYPES[mimeType] ?? "other";
}

export function validateAttachment(input: {
  fileName: string;
  mimeType?: string;
  sizeBytes: number;
}): ValidationResult {
  const mimeType = guessMimeType(input.fileName, input.mimeType);
  if (!(mimeType in ALLOWED_MIME_TYPES)) {
    return { ok: false, reason: `Tipo de archivo no permitido: ${mimeType}.` };
  }
  if (input.sizeBytes <= 0) {
    return { ok: false, reason: "El archivo está vacío." };
  }
  if (input.sizeBytes > MAX_FILE_SIZE_BYTES) {
    return {
      ok: false,
      reason: `El archivo supera el tamaño máximo de ${MAX_FILE_SIZE_BYTES} bytes.`,
    };
  }
  const ext = extensionFromFileName(input.fileName);
  if (!ext) {
    return { ok: false, reason: "El archivo no tiene extensión." };
  }
  return { ok: true };
}

export { ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES };
