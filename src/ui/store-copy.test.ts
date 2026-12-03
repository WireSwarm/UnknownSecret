// Rôle : vérifie `recordCopy` du magasin : la première copie d'un mot de passe donné entre dans l'historique (session), les suivantes non.
// Contrainte : la carte de sortie (lot suivant) appelle `recordCopy` à chaque copie et `resetCopied` à chaque génération.
import { describe, expect, it } from "vitest";

import { STORAGE_KEYS } from "@/core";
import { memoryStore } from "./persistence";
import { createAppStore } from "./store";

function make() {
  const session = memoryStore();
  let clock = 5_000;
  const store = createAppStore({
    local: memoryStore(),
    session,
    navigatorLanguage: "fr-FR",
    now: () => clock++,
    rng: () => 3,
  });
  return { store, session };
}

describe("recordCopy", () => {
  it("la première copie ajoute une entrée complète, la seconde du même mot de passe ne fait rien", () => {
    const { store, session } = make();
    expect(store.getState().recordCopy("p@ss", 42.5)).toBe(true);
    expect(store.getState().recordCopy("p@ss", 42.5)).toBe(false);
    const [entry, ...rest] = store.getState().history;
    expect(rest).toEqual([]);
    expect(entry).toMatchObject({
      password: "p@ss",
      entropy: 42.5,
      favorite: false,
      name: "",
    });
    expect(entry?.timestamp).toBeGreaterThanOrEqual(5_000);
    expect(JSON.parse(session.get(STORAGE_KEYS.history) ?? "[]")).toHaveLength(1);
  });

  it("un autre mot de passe s'ajoute ; après resetCopied (nouvelle génération) le même s'ajoute de nouveau", () => {
    const { store } = make();
    const a = () => store.getState();
    a().recordCopy("un", 1);
    a().recordCopy("deux", 2);
    expect(a().history.map((h) => h.password)).toEqual(["un", "deux"]);
    a().resetCopied();
    expect(a().recordCopy("deux", 2)).toBe(true);
    expect(a().history.map((h) => h.password)).toEqual(["un", "deux", "deux"]);
  });
});
