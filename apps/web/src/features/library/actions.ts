"use server";

import {
  createLibraryItem,
  deleteLibraryItem,
  getLibraryItem,
  updateLibraryItem,
  type DatabaseErrorCode,
  type JsonObject,
  type LibraryItemKind,
  type LibraryItemStatus,
} from "@genpilot/database";
import {
  checkDescription,
  checkName,
  checkSlug,
  isUuid,
  slugify,
  type DataIssue,
} from "@genpilot/shared";
import { authorize } from "@genpilot/security";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { canWriteWorkspace, loadWorkspaceAccess } from "@/lib/workspace";
import type { LibraryFormState } from "@/features/library/form-state";
import { isLibraryKind, isLibraryStatus } from "@/features/library/library-options";

function readField(formData: FormData, name: string): string {
  const value = formData.get(name);
  return typeof value === "string" ? value.trim() : "";
}

function databaseMessage(code: DatabaseErrorCode): string {
  switch (code) {
    case "conflict":
      return "Ya existe un recurso con ese identificador y tipo.";
    case "invalid":
      return "Los datos no cumplen una regla de la base de datos.";
    case "forbidden":
      return "Tu cuenta no puede hacer este cambio.";
    case "not_found":
      return "El recurso no existe o no tienes acceso.";
    case "unavailable":
      return "La base de datos no está disponible ahora.";
    default:
      return "No se pudo completar la operación.";
  }
}

function errorState(message: string, issues?: readonly DataIssue[]): LibraryFormState {
  return { status: "error", message, ...(issues && issues.length > 0 ? { issues } : {}) };
}

function parseContent(raw: string): { ok: true; value: JsonObject } | { ok: false } {
  const text = raw.trim();
  if (text.length === 0) return { ok: true, value: {} };
  try {
    const parsed: unknown = JSON.parse(text);
    if (typeof parsed !== "object" || parsed === null || Array.isArray(parsed)) {
      return { ok: false };
    }
    return { ok: true, value: parsed as JsonObject };
  } catch {
    return { ok: false };
  }
}

type OpenResult =
  | {
      ok: true;
      access: Extract<Awaited<ReturnType<typeof loadWorkspaceAccess>>, { ok: true }>["data"];
    }
  | { ok: false; state: LibraryFormState };

async function openWrite(): Promise<OpenResult> {
  const access = await loadWorkspaceAccess();
  if (!access.ok) return { ok: false, state: errorState(access.message) };
  if (!authorize(access.data.user, "chat:write").allowed || !canWriteWorkspace(access.data)) {
    return { ok: false, state: errorState("Tu cuenta no puede cambiar datos de este espacio.") };
  }
  return { ok: true, access: access.data };
}

type ParsedItem = {
  name: string;
  slug: string;
  description: string;
  kind: LibraryItemKind;
  status: LibraryItemStatus;
  content: JsonObject;
};

function parseItem(
  formData: FormData,
): { ok: true; value: ParsedItem } | { ok: false; issues: DataIssue[] } {
  const name = readField(formData, "name");
  const rawSlug = readField(formData, "slug").toLowerCase();
  const slug = rawSlug.length > 0 ? rawSlug : slugify(name);
  const description = readField(formData, "description");
  const rawKind = readField(formData, "kind");
  const rawStatus = readField(formData, "status");
  const parsedContent = parseContent(readField(formData, "content"));
  const issues: DataIssue[] = [];

  const nameIssue = checkName(name);
  if (nameIssue) issues.push(nameIssue);
  const slugIssue = checkSlug(slug);
  if (slugIssue) issues.push(slugIssue);
  const descriptionIssue = checkDescription(description);
  if (descriptionIssue) issues.push(descriptionIssue);
  if (!isLibraryKind(rawKind)) {
    issues.push({ field: "kind", message: "Elige un tipo de recurso válido." });
  }
  if (!isLibraryStatus(rawStatus)) {
    issues.push({ field: "status", message: "Elige un estado válido." });
  }
  if (!parsedContent.ok) {
    issues.push({
      field: "content",
      message: "El contenido debe ser un objeto JSON, por ejemplo {}.",
    });
  }
  if (
    issues.length > 0 ||
    !parsedContent.ok ||
    !isLibraryKind(rawKind) ||
    !isLibraryStatus(rawStatus)
  ) {
    return { ok: false, issues };
  }
  return {
    ok: true,
    value: {
      name,
      slug,
      description,
      kind: rawKind,
      status: rawStatus,
      content: parsedContent.value,
    },
  };
}

export async function createLibraryItemAction(
  _previous: LibraryFormState,
  formData: FormData,
): Promise<LibraryFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const parsed = parseItem(formData);
  if (!parsed.ok) return errorState("Revisa los campos.", parsed.issues);

  const result = await createLibraryItem(context.access.db, {
    workspaceId: context.access.workspace.id,
    createdBy: context.access.user.id,
    ...parsed.value,
  });
  if (!result.ok) return errorState(databaseMessage(result.error.code));

  revalidatePath("/", "layout");
  revalidatePath("/biblioteca");
  return { status: "success", message: `Recurso «${result.data.name}» creado.` };
}

export async function updateLibraryItemAction(
  _previous: LibraryFormState,
  formData: FormData,
): Promise<LibraryFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const itemId = readField(formData, "itemId");
  if (!isUuid(itemId)) {
    return errorState("Recurso no válido.", [
      { field: "libraryItemId", message: "Recurso no válido." },
    ]);
  }
  const parsed = parseItem(formData);
  if (!parsed.ok) return errorState("Revisa los campos.", parsed.issues);

  const current = await getLibraryItem(context.access.db, itemId);
  if (!current.ok) return errorState(databaseMessage(current.error.code));
  if (!current.data || current.data.workspaceId !== context.access.workspace.id) {
    return errorState("El recurso no existe o no tienes acceso.");
  }

  const result = await updateLibraryItem(context.access.db, itemId, parsed.value);
  if (!result.ok) return errorState(databaseMessage(result.error.code));

  revalidatePath("/", "layout");
  revalidatePath("/biblioteca");
  revalidatePath(`/biblioteca/${itemId}`);
  return { status: "success", message: `Recurso «${result.data.name}» actualizado.` };
}

export async function deleteLibraryItemAction(
  _previous: LibraryFormState,
  formData: FormData,
): Promise<LibraryFormState> {
  const context = await openWrite();
  if (!context.ok) return context.state;

  const itemId = readField(formData, "itemId");
  if (!isUuid(itemId)) {
    return errorState("Recurso no válido.", [
      { field: "libraryItemId", message: "Recurso no válido." },
    ]);
  }

  const current = await getLibraryItem(context.access.db, itemId);
  if (!current.ok) return errorState(databaseMessage(current.error.code));
  if (!current.data || current.data.workspaceId !== context.access.workspace.id) {
    return errorState("El recurso no existe o no tienes acceso.");
  }

  const result = await deleteLibraryItem(context.access.db, itemId);
  if (!result.ok) return errorState(databaseMessage(result.error.code));
  if (!result.data) return errorState("El recurso no existe o no tienes acceso.");

  revalidatePath("/", "layout");
  revalidatePath("/biblioteca");
  redirect("/biblioteca");
}
