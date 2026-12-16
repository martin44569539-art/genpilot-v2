"use client";

import { Button, Field, Input } from "@genpilot/ui";
import { useActionState } from "react";
import {
  createApplicationAction,
  createConversationAction,
  createProjectAction,
  uploadFileAction,
} from "@/features/data/actions";
import { INITIAL_DATA_STATE, type DataFormState } from "@/features/data/form-state";
import type { DataIssue } from "@genpilot/shared";

export type SelectOption = { id: string; label: string };

function issueFor(
  issues: readonly DataIssue[] | undefined,
  field: DataIssue["field"],
): string | undefined {
  return issues?.find((issue) => issue.field === field)?.message;
}

function FormStatus({ state }: { state: DataFormState }) {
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

export function CreateProjectForm({ workspaceId }: { workspaceId: string }) {
  const [state, action, pending] = useActionState(createProjectAction, INITIAL_DATA_STATE);
  const nameError = issueFor(state.issues, "name");
  const slugError = issueFor(state.issues, "slug");

  return (
    <form className="form-stack" action={action} noValidate>
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <FormStatus state={state} />
      <Field id="project-name" label="Nombre del proyecto" error={nameError}>
        <Input
          id="project-name"
          name="name"
          required
          placeholder="Landing del estudio"
          aria-invalid={nameError ? true : undefined}
        />
      </Field>
      <Field
        id="project-slug"
        label="Identificador (opcional)"
        hint="Minúsculas, números y guiones. Si lo dejas vacío, se deriva del nombre."
        error={slugError}
      >
        <Input
          id="project-slug"
          name="slug"
          placeholder="landing-estudio"
          aria-invalid={slugError ? true : undefined}
        />
      </Field>
      <div className="form-actions">
        <Button type="submit" loading={pending}>
          Crear proyecto
        </Button>
      </div>
    </form>
  );
}

export function CreateApplicationForm({ projects }: { projects: SelectOption[] }) {
  const [state, action, pending] = useActionState(createApplicationAction, INITIAL_DATA_STATE);
  const projectError = issueFor(state.issues, "projectId");
  const nameError = issueFor(state.issues, "name");
  const slugError = issueFor(state.issues, "slug");
  const disabled = projects.length === 0;

  return (
    <form className="form-stack" action={action} noValidate>
      <FormStatus state={state} />
      {disabled ? <p className="data-empty">Crea un proyecto antes de una aplicación.</p> : null}
      <Field id="application-project" label="Proyecto" error={projectError}>
        <select
          id="application-project"
          name="projectId"
          className="gp-input"
          defaultValue={projects[0]?.id ?? ""}
          disabled={disabled}
        >
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.label}
            </option>
          ))}
        </select>
      </Field>
      <Field id="application-name" label="Nombre de la aplicación" error={nameError}>
        <Input
          id="application-name"
          name="name"
          required
          placeholder="Web"
          aria-invalid={nameError ? true : undefined}
        />
      </Field>
      <Field
        id="application-slug"
        label="Identificador (opcional)"
        hint="Minúsculas, números y guiones. Si lo dejas vacío, se deriva del nombre."
        error={slugError}
      >
        <Input
          id="application-slug"
          name="slug"
          placeholder="web"
          aria-invalid={slugError ? true : undefined}
        />
      </Field>
      <div className="form-actions">
        <Button type="submit" loading={pending} disabled={disabled}>
          Crear aplicación
        </Button>
      </div>
    </form>
  );
}

export function CreateConversationForm({
  workspaceId,
  projects,
}: {
  workspaceId: string;
  projects: SelectOption[];
}) {
  const [state, action, pending] = useActionState(createConversationAction, INITIAL_DATA_STATE);
  const titleError = issueFor(state.issues, "title");
  const projectError = issueFor(state.issues, "projectId");

  return (
    <form className="form-stack" action={action} noValidate>
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <FormStatus state={state} />
      <Field id="conversation-title" label="Título" error={titleError}>
        <Input
          id="conversation-title"
          name="title"
          required
          placeholder="Ideas para la landing"
          aria-invalid={titleError ? true : undefined}
        />
      </Field>
      <Field
        id="conversation-project"
        label="Proyecto (opcional)"
        error={projectError}
        hint="La conversación queda en el espacio, con o sin proyecto."
      >
        <select id="conversation-project" name="projectId" className="gp-input" defaultValue="">
          <option value="">Sin proyecto</option>
          {projects.map((project) => (
            <option key={project.id} value={project.id}>
              {project.label}
            </option>
          ))}
        </select>
      </Field>
      <div className="form-actions">
        <Button type="submit" loading={pending}>
          Crear conversación
        </Button>
      </div>
    </form>
  );
}

export function UploadFileForm({ workspaceId }: { workspaceId: string }) {
  const [state, action, pending] = useActionState(uploadFileAction, INITIAL_DATA_STATE);
  const fileError = issueFor(state.issues, "file");

  return (
    <form className="form-stack" action={action} noValidate>
      <input type="hidden" name="workspaceId" value={workspaceId} />
      <FormStatus state={state} />
      <Field
        id="data-file"
        label="Archivo para la biblioteca"
        hint="Hasta 10 MB. Tipos: png, jpeg, webp, svg, json, markdown o texto."
        error={fileError}
      >
        <input
          id="data-file"
          name="file"
          type="file"
          className="gp-input"
          accept="image/png,image/jpeg,image/webp,image/svg+xml,application/json,text/markdown,text/plain"
          required
          aria-invalid={fileError ? true : undefined}
        />
      </Field>
      <div className="form-actions">
        <Button type="submit" loading={pending}>
          Subir archivo
        </Button>
      </div>
    </form>
  );
}
