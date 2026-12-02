// Rôle : tests des règles d'interface pures du panneau Configuration.
import { describe, expect, it } from "vitest";

import { SETS_ORDER, setHighlight } from "@/core";
import {
  actualLength,
  helpPlacement,
  isCommit,
  reversed,
  setAppearance,
  sizeTooltip,
  sliderLengthAfterGeneration,
} from "./config-logic";

describe("setAppearance", () => {
  it("l'actif l'emporte sur le survol pour les couleurs, le survol l'emporte pour l'échelle", () => {
    expect(setAppearance("active", true)).toEqual({ look: "active", scale: "hover" });
    expect(setAppearance("active", false)).toEqual({ look: "active", scale: "none" });
  });
  it("survolé, puis inclus, puis enfant, puis repos", () => {
    expect(setAppearance(null, true)).toEqual({ look: "hover", scale: "hover" });
    expect(setAppearance("included", false)).toEqual({ look: "included", scale: "included" });
    expect(setAppearance("child", false)).toEqual({ look: "child", scale: "none" });
    expect(setAppearance(null, false)).toEqual({ look: "idle", scale: "none" });
  });
  it("Emojis actif, survol de Langues Actives : Langues survolé, ASCII Étendu et Symboles enfants, survol inclut ses voisins de gauche", () => {
    const hover = "active_languages" as const;
    const looks = SETS_ORDER.map(
      (k) => setAppearance(setHighlight(k, "emojis", hover), k === hover).look,
    );
    expect(looks).toEqual(["included", "included", "hover", "active", "idle"]);
  });
});

describe("tooltips et position", () => {
  it("description, retour à la ligne, taille localisée et unité", () => {
    expect(sizeTooltip("+ Emojis", 1234, "characters")).toBe(
      `+ Emojis\n${(1234).toLocaleString()} characters`,
    );
    expect(sizeTooltip("x", undefined, "characters")).toBe("x\n? characters");
  });
  it("la liste des jeux est inversée sans muter l'original", () => {
    expect(reversed(SETS_ORDER)[0]).toBe("all_unicode");
    expect(SETS_ORDER[0]).toBe("ascii_extended");
  });
  it("popover : 5 px sous le bouton, décalé de 240 px, jamais sous 10 px du bord", () => {
    expect(helpPlacement({ bottom: 100, left: 500 }, 0)).toEqual({ top: 105, left: 260 });
    expect(helpPlacement({ bottom: 100, left: 100 }, 0)).toEqual({ top: 105, left: 10 });
    expect(helpPlacement({ bottom: 0, left: 300 }, 50)).toEqual({ top: 5, left: 110 });
  });
});

describe("validation et longueur", () => {
  it("Entrée ou perte de focus valident, le reste non", () => {
    expect(isCommit("keydown", "Enter")).toBe(true);
    expect(isCommit("blur", "")).toBe(true);
    expect(isCommit("keydown", "a")).toBe(false);
  });
  it("longueur réelle en points de code", () => {
    expect(actualLength("a😀b")).toBe(3);
    expect(actualLength("")).toBe(0);
    expect(actualLength(undefined)).toBe(0);
  });
  it("le curseur se cale sur le mot de passe en mode octets seulement (unités UTF-16)", () => {
    expect(sliderLengthAfterGeneration(72, "abcd")).toBe(4);
    expect(sliderLengthAfterGeneration(72, "a😀")).toBe(3);
    expect(sliderLengthAfterGeneration(null, "abcd")).toBeNull();
    expect(sliderLengthAfterGeneration(72, "")).toBeNull();
  });
});
