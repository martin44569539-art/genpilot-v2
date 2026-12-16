import type { ApplicationStatus, ProjectStatus } from "@genpilot/database";

export const PROJECT_STATUS_OPTIONS: ReadonlyArray<{ value: ProjectStatus; label: string }> = [
  { value: "active", label: "Activo" },
  { value: "archived", label: "Archivado" },
];

export const APPLICATION_STATUS_OPTIONS: ReadonlyArray<{
  value: ApplicationStatus;
  label: string;
}> = [
  { value: "draft", label: "Borrador" },
  { value: "building", label: "En construcción" },
  { value: "ready", label: "Lista" },
  { value: "failed", label: "Fallida" },
  { value: "archived", label: "Archivada" },
];

export const APPLICATION_FRAMEWORK_OPTIONS: ReadonlyArray<{ value: string; label: string }> = [
  { value: "next", label: "Next.js" },
  { value: "react", label: "React" },
  { value: "static", label: "Sitio estático" },
  { value: "other", label: "Otro" },
];

export function projectStatusLabel(status: ProjectStatus): string {
  return PROJECT_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
}

export function applicationStatusLabel(status: ApplicationStatus): string {
  return APPLICATION_STATUS_OPTIONS.find((option) => option.value === status)?.label ?? status;
}

export function frameworkLabel(framework: string): string {
  return (
    APPLICATION_FRAMEWORK_OPTIONS.find((option) => option.value === framework)?.label ?? framework
  );
}

export function formatDateTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat("es", { dateStyle: "medium", timeStyle: "short" }).format(date);
}

export function isProjectStatusFilter(value: string): value is ProjectStatus | "" {
  return value === "" || value === "active" || value === "archived";
}
