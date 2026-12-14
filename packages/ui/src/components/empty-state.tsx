import { cn } from "@genpilot/shared";
import type { ReactNode } from "react";

export type EmptyStateProps = {
  title: string;
  description?: string;
  icon?: ReactNode;
  action?: ReactNode;
  className?: string;
};

/** What a region shows when it has nothing to display yet. */
export function EmptyState({ title, description, icon, action, className }: EmptyStateProps) {
  return (
    <div className={cn("gp-empty-state", className)}>
      {icon ? <div className="gp-empty-state__icon">{icon}</div> : null}
      <h2 className="gp-empty-state__title">{title}</h2>
      {description ? <p className="gp-empty-state__description">{description}</p> : null}
      {action}
    </div>
  );
}
