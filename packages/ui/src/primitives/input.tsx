import { cn } from "@genpilot/shared";
import type { InputHTMLAttributes } from "react";

export type InputProps = InputHTMLAttributes<HTMLInputElement>;

/** Text input. Pair it with `Field` for a label and an error message. */
export function Input({ className, type = "text", ...rest }: InputProps) {
  return <input type={type} className={cn("gp-input", className)} {...rest} />;
}
