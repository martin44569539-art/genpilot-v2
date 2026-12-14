import { cn } from "@genpilot/shared";
import type { ReactNode } from "react";

export type BadgeProps = {
  children: ReactNode;
  tone?: "neutral" | "accent";
  className?: string;
};

/** Small status label, for example "Nuevo" or "Borrador". */
export function Badge({ children, tone = "neutral", className }: BadgeProps) {
  return (
    <span className={cn("gp-badge", tone === "accent" && "gp-badge--accent", className)}>
      {children}
    </span>
  );
}
