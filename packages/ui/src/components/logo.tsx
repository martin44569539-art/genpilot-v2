import { cn } from "@genpilot/shared";

export type LogoProps = {
  /** Show the name next to the mark. */
  withWordmark?: boolean;
  className?: string;
};

/** GenPilot mark: a compass needle inside a rounded tile. */
export function Logo({ withWordmark = true, className }: LogoProps) {
  return (
    <span className={cn("gp-logo", className)}>
      <svg
        className="gp-logo__mark"
        width="28"
        height="28"
        viewBox="0 0 32 32"
        role="img"
        aria-label="GenPilot"
      >
        <rect width="32" height="32" rx="9" fill="currentColor" />
        <path
          d="M16 6.5 20.4 16 16 25.5 11.6 16 16 6.5Z"
          fill="var(--gp-accent-text)"
          opacity="0.92"
        />
        <circle cx="16" cy="16" r="1.9" fill="currentColor" />
      </svg>
      {withWordmark ? <span className="gp-logo__wordmark">GenPilot</span> : null}
    </span>
  );
}
