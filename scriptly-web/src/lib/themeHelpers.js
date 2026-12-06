export const THEME_STORAGE_KEY = "scriptly-theme";

/**
 * Resolves the initial theme preference ("dark" or "light") based on stored value
 * and system OS preference fallback.
 *
 * @param {string | null} storedTheme - Value read from localStorage
 * @param {boolean} prefersDark - Result of prefers-color-scheme: dark media query
 * @returns {"dark" | "light"}
 */
export function resolveInitialTheme(storedTheme, prefersDark = false) {
  if (storedTheme === "dark" || storedTheme === "light") {
    return storedTheme;
  }
  return prefersDark ? "dark" : "light";
}

/**
 * Returns the toggled theme mode.
 *
 * @param {"dark" | "light"} currentTheme
 * @returns {"dark" | "light"}
 */
export function getNextTheme(currentTheme) {
  return currentTheme === "dark" ? "light" : "dark";
}
