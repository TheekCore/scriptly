import { describe, it, expect } from "vitest";
import { resolveInitialTheme, getNextTheme } from "./themeHelpers.js";

describe("Theme Helpers", () => {
  it("uses stored theme preference when valid", () => {
    expect(resolveInitialTheme("dark", false)).toBe("dark");
    expect(resolveInitialTheme("light", true)).toBe("light");
  });

  it("falls back to OS preference when stored theme is missing or invalid", () => {
    expect(resolveInitialTheme(null, true)).toBe("dark");
    expect(resolveInitialTheme(null, false)).toBe("light");
    expect(resolveInitialTheme("invalid", true)).toBe("dark");
    expect(resolveInitialTheme("", false)).toBe("light");
  });

  it("toggles cleanly between light and dark", () => {
    expect(getNextTheme("light")).toBe("dark");
    expect(getNextTheme("dark")).toBe("light");
  });
});
