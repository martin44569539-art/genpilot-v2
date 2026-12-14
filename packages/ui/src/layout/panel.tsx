import { cn } from "@genpilot/shared";
import type { ReactNode } from "react";

export type PanelProps = {
  title?: string;
  description?: string;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
};

/** Bordered surface that groups content under one heading. */
export function Panel({ title, description, actions, children, className }: PanelProps) {
  return (
    <section className={cn("gp-panel", className)}>
      {title || actions ? (
        <header className="gp-panel__header">
          <div>
            {title ? <h2 className="gp-panel__title">{title}</h2> : null}
            {description ? <p className="gp-panel__description">{description}</p> : null}
          </div>
          {actions ? <div>{actions}</div> : null}
        </header>
      ) : null}
      {children}
    </section>
  );
}
