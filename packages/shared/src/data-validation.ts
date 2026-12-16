/** Validation for the data page forms. It runs before any database call. */

export type DataField =
  | "workspaceId"
  | "projectId"
  | "applicationId"
  | "libraryItemId"
  | "name"
  | "slug"
  | "title"
  | "file"
  | "description"
  | "status"
  | "framework"
  | "kind"
  | "content";

export type DataIssue = { field: DataField; message: string };

export const NAME_MIN_LENGTH = 2;
export const NAME_MAX_LENGTH = 80;
export const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{1,47}$/;
export const DESCRIPTION_MAX_LENGTH = 500;

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const FILE_NAME_PATTERN = /^[A-Za-z0-9][A-Za-z0-9._-]{0,119}$/;

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value.trim().toLowerCase());
}

/** Turns a display name into a lowercase slug with hyphens. */
export function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
    .replace(/-+$/g, "");
}

export function checkName(value: string, field: DataField = "name"): DataIssue | null {
  const text = value.trim();
  if (text.length === 0) return { field, message: "Escribe un nombre." };
  if (text.length < NAME_MIN_LENGTH) {
    return { field, message: "El nombre necesita al menos 2 caracteres." };
  }
  if (text.length > NAME_MAX_LENGTH) {
    return { field, message: "El nombre llega a 80 caracteres como máximo." };
  }
  return null;
}

export function checkSlug(value: string): DataIssue | null {
  if (!SLUG_PATTERN.test(value)) {
    return {
      field: "slug",
      message: "El identificador usa minúsculas, números y guiones (2 a 48).",
    };
  }
  return null;
}

export function checkDescription(
  value: string,
  field: DataField = "description",
  maxLength: number = DESCRIPTION_MAX_LENGTH,
): DataIssue | null {
  if (value.trim().length > maxLength) {
    return {
      field,
      message: `La descripción llega a ${maxLength} caracteres como máximo.`,
    };
  }
  return null;
}

export function checkFileName(value: string): DataIssue | null {
  if (!FILE_NAME_PATTERN.test(value) || value.includes("..")) {
    return {
      field: "file",
      message: "El nombre solo admite letras, números, puntos, guiones y guion bajo.",
    };
  }
  return null;
}
