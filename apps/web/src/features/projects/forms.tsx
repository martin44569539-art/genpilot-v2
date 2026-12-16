"use client";

import { Button, Field, Input, Textarea } from "@genpilot/ui";
import { useActionState } from "react";
import {
  createApplicationAction,
  createProjectAction,
  deleteApplicationAction,
  deleteProjectAction,
  updateApplicationAction,
  updateProjectAction,
} from "@/features/projects/actions";
import { INITIAL_PROJECT_STATE, type ProjectFormState } from "@/features/projects/form-state";
import {
  APPLICATION_FRAMEWORK_OPTIONS,
  APPLICATION_STATUS_OPTIONS,
  PROJECT_STATUS_OPTIONS,
} from "@/features/projects/project-labels";
import type { Application, Project } from "@genpilot/database";
import type { DataIssue } from "@genpilot/shared";

function issueFor(
  issues: readonly DataIssue[] | undefined,
  field: DataIssue["field"],
): string | undefined {
  return issues?.find((issue) => issue.field === field)?.message;
}

function FormStatus({ state }: { state: ProjectFormState }) {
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

export function CreateProjectForm() {
  const [state, action, pending] = useActionState(createProjectAction, INITIAL_PROJECT_STATE);
  const nameError = issueFor(state.issues, "name");
  const slugError = issueFor(state.issues, "slug");
  const descriptionError = issueFor(state.issues, "description");

  return (
    <form className="form-stack" action={action} noValidate id="nuevo">
      <FormStatus state={state} />
      <Field id="project-create-name" label="Nombre del proyecto" error={nameError}>
        <Input
          id="project-create-name"
          name="name"
          required
          placeholder="Landing del estudio"
          aria-invalid={nameError ? true : undefined}
        />
      </Field>
      <Field
        id="project-create-slug"
        label="Identificador (opcional)"
        hint="Minúsculas, números y guiones. Si lo dejas vacío, se deriva del nombre."
        error={slugError}
      >
        <Input
          id="project-create-slug"
          name="slug"
          placeholder="landing-estudio"
          aria-invalid={slugError ? true : undefined}
        />
      </Field>
      <Field
        id="project-create-description"
        label="Descripción (opcional)"
        error={descriptionError}
      >
        <Textarea
          id="project-create-description"
          name="description"
          rows={3}
          placeholder="Qué quieres construir en este proyecto."
          aria-invalid={descriptionError ? true : undefined}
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

export function EditProjectForm({ project }: { project: Project }) {
  const [state, action, pending] = useActionState(updateProjectAction, INITIAL_PROJECT_STATE);
  const nameError = issueFor(state.issues, "name");
  const slugError = issueFor(state.issues, "slug");
  const descriptionError = issueFor(state.issues, "description");
  const statusError = issueFor(state.issues, "status");

  return (
    <form className="form-stack" action={action} noValidate>
      <input type="hidden" name="projectId" value={project.id} />
      <FormStatus state={state} />
      <Field id="project-edit-name" label="Nombre" error={nameError}>
        <Input
          id="project-edit-name"
          name="name"
          required
          defaultValue={project.name}
          aria-invalid={nameError ? true : undefined}
        />
      </Field>
      <Field
        id="project-edit-slug"
        label="Identificador"
        hint="Minúsculas, números y guiones (2 a 48)."
        error={slugError}
      >
        <Input
          id="project-edit-slug"
          name="slug"
          required
          defaultValue={project.slug}
          aria-invalid={slugError ? true : undefined}
        />
      </Field>
      <Field id="project-edit-description" label="Descripción" error={descriptionError}>
        <Textarea
          id="project-edit-description"
          name="description"
          rows={3}
          defaultValue={project.description}
          aria-invalid={descriptionError ? true : undefined}
        />
      </Field>
      <Field id="project-edit-status" label="Estado" error={statusError}>
        <select
          id="project-edit-status"
          name="status"
          className="gp-input"
          defaultValue={project.status}
        >
          {PROJECT_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
      <div className="form-actions">
        <Button type="submit" loading={pending}>
          Guardar proyecto
        </Button>
      </div>
    </form>
  );
}

export function DeleteProjectForm({
  projectId,
  projectName,
}: {
  projectId: string;
  projectName: string;
}) {
  const [state, action, pending] = useActionState(deleteProjectAction, INITIAL_PROJECT_STATE);

  return (
    <form
      className="form-stack"
      action={action}
      onSubmit={(event) => {
        if (
          !window.confirm(
            `¿Eliminar el proyecto «${projectName}»? Se borran también sus aplicaciones.`,
          )
        ) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="projectId" value={projectId} />
      <FormStatus state={state} />
      <div className="danger-zone">
        <p className="danger-zone__text">
          Borrar el proyecto elimina también sus aplicaciones. No se puede deshacer.
        </p>
        <Button type="submit" variant="danger" loading={pending}>
          Eliminar proyecto
        </Button>
      </div>
    </form>
  );
}

export function CreateApplicationForm({ projectId }: { projectId: string }) {
  const [state, action, pending] = useActionState(createApplicationAction, INITIAL_PROJECT_STATE);
  const nameError = issueFor(state.issues, "name");
  const slugError = issueFor(state.issues, "slug");
  const frameworkError = issueFor(state.issues, "framework");

  return (
    <form className="form-stack" action={action} noValidate>
      <input type="hidden" name="projectId" value={projectId} />
      <FormStatus state={state} />
      <Field id="application-create-name" label="Nombre de la aplicación" error={nameError}>
        <Input
          id="application-create-name"
          name="name"
          required
          placeholder="Web"
          aria-invalid={nameError ? true : undefined}
        />
      </Field>
      <Field
        id="application-create-slug"
        label="Identificador (opcional)"
        hint="Minúsculas, números y guiones. Si lo dejas vacío, se deriva del nombre."
        error={slugError}
      >
        <Input
          id="application-create-slug"
          name="slug"
          placeholder="web"
          aria-invalid={slugError ? true : undefined}
        />
      </Field>
      <Field id="application-create-framework" label="Marco" error={frameworkError}>
        <select
          id="application-create-framework"
          name="framework"
          className="gp-input"
          defaultValue="next"
        >
          {APPLICATION_FRAMEWORK_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
      <div className="form-actions">
        <Button type="submit" loading={pending}>
          Crear aplicación
        </Button>
      </div>
    </form>
  );
}

export function EditApplicationForm({
  application,
  projectId,
}: {
  application: Application;
  projectId: string;
}) {
  const [state, action, pending] = useActionState(updateApplicationAction, INITIAL_PROJECT_STATE);
  const nameError = issueFor(state.issues, "name");
  const slugError = issueFor(state.issues, "slug");
  const frameworkError = issueFor(state.issues, "framework");
  const statusError = issueFor(state.issues, "status");

  return (
    <form className="form-stack" action={action} noValidate>
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="applicationId" value={application.id} />
      <FormStatus state={state} />
      <Field id={`application-name-${application.id}`} label="Nombre" error={nameError}>
        <Input
          id={`application-name-${application.id}`}
          name="name"
          required
          defaultValue={application.name}
          aria-invalid={nameError ? true : undefined}
        />
      </Field>
      <Field id={`application-slug-${application.id}`} label="Identificador" error={slugError}>
        <Input
          id={`application-slug-${application.id}`}
          name="slug"
          required
          defaultValue={application.slug}
          aria-invalid={slugError ? true : undefined}
        />
      </Field>
      <Field id={`application-framework-${application.id}`} label="Marco" error={frameworkError}>
        <select
          id={`application-framework-${application.id}`}
          name="framework"
          className="gp-input"
          defaultValue={application.framework}
        >
          {APPLICATION_FRAMEWORK_OPTIONS.some(
            (option) => option.value === application.framework,
          ) ? null : (
            <option value={application.framework}>{application.framework}</option>
          )}
          {APPLICATION_FRAMEWORK_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
      <Field id={`application-status-${application.id}`} label="Estado" error={statusError}>
        <select
          id={`application-status-${application.id}`}
          name="status"
          className="gp-input"
          defaultValue={application.status}
        >
          {APPLICATION_STATUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </Field>
      <div className="form-actions">
        <Button type="submit" variant="secondary" loading={pending}>
          Guardar aplicación
        </Button>
      </div>
    </form>
  );
}

export function DeleteApplicationForm({
  applicationId,
  applicationName,
  projectId,
}: {
  applicationId: string;
  applicationName: string;
  projectId: string;
}) {
  const [state, action, pending] = useActionState(deleteApplicationAction, INITIAL_PROJECT_STATE);

  return (
    <form
      className="form-stack"
      action={action}
      onSubmit={(event) => {
        if (!window.confirm(`¿Eliminar la aplicación «${applicationName}»?`)) {
          event.preventDefault();
        }
      }}
    >
      <input type="hidden" name="projectId" value={projectId} />
      <input type="hidden" name="applicationId" value={applicationId} />
      <FormStatus state={state} />
      <div className="form-actions">
        <Button type="submit" variant="danger" size="sm" loading={pending}>
          Eliminar aplicación
        </Button>
      </div>
    </form>
  );
}
