import { cn } from "@genpilot/shared";

export type SpinnerProps = {
  /** Read by screen readers. Use "Cargando" for a generic wait. */
  label?: string;
  className?: string;
};

/** Loading indicator. Announces the wait instead of spinning silently. */
export function Spinner({ label = "Cargando", className }: SpinnerProps) {
  return (
    <span className={cn("gp-spinner-wrap", className)} role="status">
      <span className="gp-spinner" aria-hidden="true" />
      <span className="gp-visually-hidden">{label}</span>
    </span>
  );
}
