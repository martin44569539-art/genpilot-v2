import { cn } from "@genpilot/shared";
import type { ButtonHTMLAttributes, ReactNode } from "react";

export type ButtonVariant = "primary" | "secondary" | "ghost" | "danger";
export type ButtonSize = "sm" | "md";

export type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  children: ReactNode;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
};

/** The only button in the system. Every action uses it. */
export function Button({
  children,
  variant = "primary",
  size = "md",
  loading = false,
  type = "button",
  className,
  disabled,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn("gp-button", `gp-button--${variant}`, `gp-button--${size}`, className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <span className="gp-spinner" aria-hidden="true" /> : null}
      <span>{children}</span>
    </button>
  );
}
