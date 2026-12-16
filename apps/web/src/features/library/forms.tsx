"use client";

import { Button, Field, Input, Textarea } from "@genpilot/ui";
import { useActionState } from "react";
import {
  createLibraryItemAction,
  deleteLibraryItemAction,
  updateLibraryItemAction,
} from "@/features/library/actions";
import { INITIAL_LIBRARY_STATE, type LibraryFormState } from "@/features/library/form-state";
import { LIBRARY_KIND_OPTIONS, LIBRARY_STATUS_OPTIONS } from "@/features/library/library-options";
import type { LibraryItem } from "@genpilot/database";
import type { DataIssue } from "@genpilot/shared";

function issueFor(
  issues: readonly DataIssue[] | undefined,
  field: DataIssue["field"],
): string | undefined {
  return issues?.find((issue) => issue.field === field)?.message;
}

function FormStatus({ state }: { state: LibraryFormState }) {
  if (state.status === "error" && state.message) {
    return (
      <p className="data-alert data-alert--error" role="alert">
        {state.message}
      </p>
    );
  }
  if (state.status === "success" && state.message) {
    return (
      <p className="data-alert data-alert--success" role="status">
        {state.message}
      </p>
    );
  }
  return null;
}

function ItemFields({
  prefix,
  item,
  state,
}: {
  prefix: string;
  item?: LibraryItem;
  state: LibraryFormState;
}) {
  const nameError = issueFor(state.issues, "name");
  const slugError = issueFor(state.issues, "slug");
  const descriptionError = issueFor(state.issues, "description");
  const kindError = issueFor(state.issues, "kind");
  const statusError = issueFor(state.issues, "status");
  const contentError = issueFor(state.issues, "content");

  return (
    <>
      <Field id={`${prefix}-name`} label="Nombre del recurso" error={nameError}>
        <Input
          id={`${prefix}-name`}
          name="name"
          required
          defaultValue={item?.name ?? ""}
          placeholder="Botón principal"
          aria-invalid={nameError ? true : undefined}
        />
      </Field>
      <Field
        id={`${prefix}-slug`}
        label="Identificador (opcional)"
        hint="Minúsculas, números y guiones. Si lo dejas vacío al crear, se deriva del nombre."
        error={slugError}
      >
        <Input
          id={`${prefix}-slug`}
          name="slug"
          defaultValue={item?.slug ?? ""}
          placeholder="boton-principal"
          aria-invalid={slugError ? true : undefined}
        />
      </Field>
      <div className="toolbar">
        <Field id={`${prefix}-kind`} label="Tipo" error={kindError} className="toolbar__field">
          <select
            id={`${prefix}-kind`}
            name="kind"
            className="gp-input"
            defaultValue={item?.kind ?? "template"}
          >
            {LIBRARY_KIND_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        <Field
          id={`${prefix}-status`}
          label="Estado"
          error={statusError}
          className="toolbar__field"
        >
          <select
            id={`${prefix}-status`}
            name="status"
            className="gp-input"
            defaultValue={item?.status ?? "draft"}
          >
            {LIBRARY_STATUS_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <Field id={`${prefix}-description`} label="Descripción (opcional)" error={descriptionError}>
        <Textarea
          id={`${prefix}-description`}
          name="description"
          rows={2}
          defaultValue={item?.description ?? ""}
          aria-invalid={descriptionError ? true : undefined}
        />
      </Field>
      <Field
        id={`${prefix}-content`}
        label="Contenido (JSON)"
        hint="Objeto JSON con los datos del recurso. Déjalo vacío para guardar {}."
        error={contentError}
      >
        <Textarea
          id={`${prefix}-content`}
          name="content"
          rows={5}
          defaultValue={item ? JSON.stringify(item.content, null, 2) : "{}"}
          aria-invalid={contentError ? true : undefined}
        />
      </Field>
    </>
  );
}

export function CreateLibraryItemForm() {
  const [state, action, pending] = useActionState(createLibraryItemAction, INITIAL_LIBRARY_STATE);

  return (
    <form className="form-stack" action={action} noValidate id="nuevo">
      <FormStatus state={state} />
      <ItemFields prefix="library-create" state={state} />
      <div className="form-actions">
        <Button type="submit" loading={pending}>
          Crear recurso
        </Button>
      </div>
    </form>
  );
}

export function EditLibraryItemForm({ item }: { item: LibraryItem }) {
  const [state, action, pending] = useActionState(updateLibraryItemAction, INITIAL_LIBRARY_STATE);

  return (
    <form className="form-stack" action={action} noValidate>
      <input type="hidden" name="itemId" value={item.id} />
      <FormStatus state={state} />
      <ItemFields prefix="library-edit" item={item} state={state} />
      <div className="form-actions">
        <Button type="submit" loading={pending}>
          Guardar recurso
        </Button>
      </div>
    </form>
  );
}

export function DeleteLibraryItemForm({ itemId, itemName }: { itemId: string; itemName: string }) {
  const [state, action, pending] = useActionState(deleteLibraryItemAction, INITIAL_LIBRARY_STATE);

  return (
    <form
      className="form-stack"
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(`¿Eliminar el recurso «${itemName}»? No se puede deshacer.`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="itemId" value={itemId} />
      <FormStatus state={state} />
      <div className="danger-zone">
        <p className="danger-zone__text">
          Borrar el recurso lo quita de la biblioteca del espacio. No se puede deshacer.
        </p>
        <Button type="submit" variant="danger" loading={pending}>
          Eliminar recurso
        </Button>
      </div>
    </form>
  );
}
