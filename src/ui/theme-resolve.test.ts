// Rôle : vérifie la résolution pure du thème (choix du poste et préférence du système).
import { describe, expect, it } from "vitest";

import { resolveTheme } from "./theme-resolve";

describe("resolveTheme", () => {
  it("suit le système en mode système", () => {
    expect(resolveTheme("system", true)).toBe("dark");
    expect(resolveTheme("system", false)).toBe("light");
  });
  it("respecte un choix forcé quel que soit le système", () => {
    expect(resolveTheme("light", true)).toBe("light");
    expect(resolveTheme("dark", false)).toBe("dark");
  });
});
