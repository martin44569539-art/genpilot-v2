export type ThemeName = "light" | "dark";

export const DEFAULT_THEME: ThemeName = "light";

/** The attribute the theme CSS keys on, and the value it accepts. */
export const THEME_ATTRIBUTE = "data-theme";

export const THEME_STORAGE_KEY = "genpilot.theme";

export function isThemeName(value: unknown): value is ThemeName {
  return value === "light" || value === "dark";
}

/**
 * Reads the theme to use on first paint. The stored value wins, then the
 * system preference, then light.
 */
export function resolveInitialTheme(stored: string | null, prefersDark: boolean): ThemeName {
  if (isThemeName(stored)) return stored;
  return prefersDark ? "dark" : "light";
}
