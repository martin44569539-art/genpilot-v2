"use client";

import { IconButton } from "@genpilot/ui";
import { useTheme } from "@/components/theme-provider";
import { MoonIcon, SunIcon } from "@/components/icons";

/** Switches between the light and the dark theme. */
export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();
  const next = theme === "dark" ? "claro" : "oscuro";

  return (
    <IconButton label={`Cambiar al tema ${next}`} onClick={toggleTheme}>
      {theme === "dark" ? <SunIcon /> : <MoonIcon />}
    </IconButton>
  );
}
