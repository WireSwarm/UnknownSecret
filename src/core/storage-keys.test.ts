import { describe, expect, it } from "vitest";
import { LEGACY_STORAGE_KEYS, readWithLegacy, STORAGE_KEYS } from "./storage-keys";

const store = (data: Record<string, string>) => (key: string) =>
  key in data ? (data[key] as string) : null;

describe("clés", () => {
  it("nouvelles clés préfixées unknownsecret.", () => {
    expect(STORAGE_KEYS).toMatchObject({
      params: "unknownsecret.params",
      presets: "unknownsecret.presets",
      lang: "unknownsecret.lang",
      history: "unknownsecret.history",
      prefs: "unknownsecret.prefs",
    });
    for (const k of Object.values(STORAGE_KEYS)) expect(k.startsWith("unknownsecret.")).toBe(true);
  });
  it("anciennes clés de l'outil d'origine", () => {
    expect(LEGACY_STORAGE_KEYS).toEqual({
      params: "usr_gen_params",
      presets: "usr_gen_presets",
      lang: "app_language",
      history: "password_history",
    });
  });
});

describe("readWithLegacy", () => {
  it("lit la nouvelle clé quand elle existe", () => {
    expect(readWithLegacy(store({ new: "n", old: "o" }), "new", "old")).toBe("n");
  });
  it("lit l'ancienne quand la nouvelle est absente", () => {
    expect(readWithLegacy(store({ old: "o" }), "new", "old")).toBe("o");
  });
  it("rien nulle part : null", () => {
    expect(readWithLegacy(store({}), "new", "old")).toBeNull();
  });
  it("une valeur vide sous la nouvelle clé masque l'ancienne", () => {
    expect(readWithLegacy(store({ new: "", old: "o" }), "new", "old")).toBe("");
  });
  it("undefined compte comme absent", () => {
    expect(readWithLegacy(() => undefined, "new", "old")).toBeNull();
  });
  it("ne supprime ni n'écrit rien : seulement des lectures", () => {
    const calls: string[] = [];
    readWithLegacy(
      (k) => {
        calls.push(k);
        return null;
      },
      "new",
      "old",
    );
    expect(calls).toEqual(["new", "old"]);
  });
  it("avec les vraies clés", () => {
    const get = store({ usr_gen_presets: "[1]" });
    expect(readWithLegacy(get, STORAGE_KEYS.presets, LEGACY_STORAGE_KEYS.presets)).toBe("[1]");
  });
});
