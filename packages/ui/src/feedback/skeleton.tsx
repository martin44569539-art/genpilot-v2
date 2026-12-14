import { cn } from "@genpilot/shared";
import type { CSSProperties } from "react";

export type SkeletonProps = {
  /** Number of placeholder lines. */
  lines?: number;
  width?: CSSProperties["width"];
  height?: CSSProperties["height"];
  className?: string;
};

/** Placeholder shape shown while content loads. */
export function Skeleton({ lines = 1, width = "100%", height = 14, className }: SkeletonProps) {
  return (
    <span className={cn("gp-skeleton-group", className)} aria-hidden="true">
      {Array.from({ length: lines }, (_, index) => (
        <span
          key={index}
          className="gp-skeleton"
          style={{ display: "block", width, height, marginTop: index === 0 ? 0 : 8 }}
        />
      ))}
    </span>
  );
}
