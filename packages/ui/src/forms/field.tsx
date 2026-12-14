import { cn } from "@genpilot/shared";
import type { ReactNode } from "react";

export type FieldProps = {
  /** Must match the id of the control inside. */
  id: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
  className?: string;
};

/** Label, control and message as one unit. Every form control uses it. */
export function Field({ id, label, hint, error, children, className }: FieldProps) {
  return (
    <div className={cn("gp-field", className)}>
      <label className="gp-label" htmlFor={id}>
        {label}
      </label>
      {children}
      {hint ? (
        <p className="gp-hint" id={`${id}-hint`}>
          {hint}
        </p>
      ) : null}
      {error ? (
        <p className="gp-error" id={`${id}-error`} role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
