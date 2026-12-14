import { cn } from "@genpilot/shared";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type IconButtonProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "children"> & {
  /** Required: an icon has no text, so the label is the only name. */
  label: string;
  children: ReactNode;
  size?: "sm" | "md";
};

/** Square button that holds one icon. Always carries an accessible label. */
export function IconButton({
  label,
  children,
  className,
  type = "button",
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      className={cn("gp-icon-button", className)}
      aria-label={label}
      title={label}
      {...rest}
    >
      {children}
    </button>
  );
}
