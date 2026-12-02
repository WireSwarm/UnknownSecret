// Rôle : tests de la table des raccourcis : résolution des touches, inactivité dans un champ, séquence `g` puis lettre, cohérence de l'aide.
import { describe, expect, it } from "vitest";

import { translate } from "@/core";
import { commandFor, keysLabel, SHORTCUTS, shortcutOf } from "./shortcuts";

const k = (key: string, over: Partial<Parameters<typeof commandFor>[0]> = {}) => ({
  key,
  ctrlKey: false,
  metaKey: false,
  shiftKey: false,
  altKey: false,
  ...over,
});

describe("commandFor", () => {
  it("Ctrl+K et Cmd+K ouvrent la palette, même dans un champ", () => {
    expect(commandFor(k("k", { ctrlKey: true }), false, true).command).toEqual({ kind: "palette" });
    expect(commandFor(k("K", { metaKey: true }), false, false).command).toEqual({
      kind: "palette",
    });
  });
  it("les touches nues agissent hors champ", () => {
    expect(commandFor(k("?", { shiftKey: true }), false, false).command).toEqual({ kind: "help" });
    expect(commandFor(k("t"), false, false).command).toEqual({ kind: "theme" });
    expect(commandFor(k("l"), false, false).command).toEqual({ kind: "lang" });
    expect(commandFor(k("r"), false, false).command).toEqual({ kind: "regenerate" });
    expect(commandFor(k("c"), false, false).command).toEqual({ kind: "copy" });
  });
  it("aucune touche nue n'agit dans un champ ou un dialogue", () => {
    for (const key of ["?", "t", "l", "r", "c", "g"]) {
      expect(commandFor(k(key), false, true)).toEqual({ command: null, armed: false });
    }
  });
  it("g puis c ou h change d'onglet ; g puis autre chose désarme", () => {
    const a = commandFor(k("g"), false, false);
    expect(a).toEqual({ command: null, armed: true });
    expect(commandFor(k("c"), a.armed, false).command).toEqual({ kind: "tab", tab: "config" });
    expect(commandFor(k("h"), true, false).command).toEqual({ kind: "tab", tab: "history" });
    expect(commandFor(k("x"), true, false)).toEqual({ command: null, armed: false });
    // `g c` n'est pas « copier ».
    expect(commandFor(k("c"), true, false).command).not.toEqual({ kind: "copy" });
  });
  it("Ctrl+C, Alt+touche et Maj+G ne déclenchent rien", () => {
    expect(commandFor(k("c", { ctrlKey: true }), false, false).command).toBeNull();
    expect(commandFor(k("r", { altKey: true }), false, false).command).toBeNull();
    expect(commandFor(k("G", { shiftKey: true }), false, false).armed).toBe(false);
  });
});

describe("table", () => {
  it("chaque raccourci a un libellé traduit dans les deux langues et une touche affichable", () => {
    for (const s of SHORTCUTS) {
      for (const lang of ["fr", "en"]) {
        expect(translate(lang, s.label)).not.toBe(s.label);
      }
      expect(keysLabel(s).length).toBeGreaterThan(0);
    }
  });
  it("pas de doublon de touche dans un même régime", () => {
    const seen = new Set(SHORTCUTS.map((s) => `${s.mod ? "m" : ""}${s.chord ? "g" : ""}${s.key}`));
    expect(seen.size).toBe(SHORTCUTS.length);
  });
  it("shortcutOf retrouve la touche d'une commande", () => {
    const found = shortcutOf({ kind: "tab", tab: "history" });
    expect(found && keysLabel(found)).toBe("g h");
  });
});
