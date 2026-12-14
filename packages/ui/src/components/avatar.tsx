import { cn } from "@genpilot/shared";

export type AvatarProps = {
  name: string;
  className?: string;
};

/** Initials avatar. Decorative: the name is printed next to it. */
export function Avatar({ name, className }: AvatarProps) {
  const initials = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");

  return (
    <span className={cn("gp-avatar", className)} aria-hidden="true">
      {initials || "GP"}
    </span>
  );
}
