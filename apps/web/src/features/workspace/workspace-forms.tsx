"use client";

import { Button, Field, Input } from "@genpilot/ui";
import { useActionState } from "react";
import { updateWorkspaceAction } from "@/features/workspace/actions";
import {
  INITIAL_WORKSPACE_STATE,
  type WorkspaceActionState,
} from "@/features/workspace/form-state";
import type { Workspace } from "@genpilot/database";
import type { DataIssue } from "@genpilot/shared";

function issueFor(
  issues: readonly DataIssue[] | undefined,
  field: DataIssue["field"],
): string | undefined {
  return issues?.find((issue) => issue.field === field)?.message;
}

function FormStatus({ state }: { state: WorkspaceActionState }) {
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

export function WorkspaceSettingsForm({
  workspace,
  canEdit,
}: {
  workspace: Workspace;
  canEdit: boolean;
}) {
  const [state, action, pending] = useActionState(updateWorkspaceAction, INITIAL_WORKSPACE_STATE);
  const nameError = issueFor(state.issues, "name");
  const slugError = issueFor(state.issues, "slug");

  return (
    <form className="form-stack" action={action} noValidate>
      <FormStatus state={state} />
      {!canEdit ? (
        <p className="data-empty">Solo el propietario del espacio puede cambiar estos datos.</p>
      ) : null}
      <Field id="workspace-name" label="Nombre del espacio" error={nameError}>
        <Input
          id="workspace-name"
          name="name"
          required
          defaultValue={workspace.name}
          disabled={!canEdit}
          aria-invalid={nameError ? true : undefined}
        />
      </Field>
      <Field
        id="workspace-slug"
        label="Identificador"
        hint="Minúsculas, números y guiones (2 a 48). Se usa en enlaces y rutas internas."
        error={slugError}
      >
        <Input
          id="workspace-slug"
          name="slug"
          required
          defaultValue={workspace.slug}
          disabled={!canEdit}
          aria-invalid={slugError ? true : undefined}
        />
      </Field>
      <div className="form-actions">
        <Button type="submit" loading={pending} disabled={!canEdit}>
          Guardar espacio
        </Button>
      </div>
    </form>
  );
}
