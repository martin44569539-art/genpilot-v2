import { cn } from "@genpilot/shared";

export type SwitchProps = {
  id: string;
  label: string;
  description?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  disabled?: boolean;
  className?: string;
};

/** On and off control with a visible label, announced as a switch. */
export function Switch({
  id,
  label,
  description,
  checked,
  onChange,
  disabled = false,
  className,
}: SwitchProps) {
  return (
    <div className={cn("gp-switch", className)}>
      <div className="gp-switch__text">
        <label className="gp-label" htmlFor={id}>
          {label}
        </label>
        {description ? <p className="gp-hint">{description}</p> : null}
      </div>
      <span className="gp-switch__control">
        <input
          id={id}
          type="checkbox"
          role="switch"
          checked={checked}
          disabled={disabled}
          onChange={(event) => onChange(event.target.checked)}
        />
        <span className="gp-switch__track" aria-hidden="true">
          <span className="gp-switch__thumb" />
        </span>
      </span>
    </div>
  );
}
