// Rôle : vérifie l'enchaînement d'import (erreur, ajout direct, conflit) et la règle de type du glisser-déposer.
import { describe, expect, it } from "vitest";

import { DEFAULT_CONFIG, exportPresets, type Preset } from "@/core";
import { isDroppableJson, runImport } from "./import-flow";

const preset = (id: number, name: string, length = DEFAULT_CONFIG.length): Preset => ({
  id,
  name,
  activeSet: null,
  config: { ...DEFAULT_CONFIG, length },
});

describe("runImport", () => {
  it("JSON invalide ou pas une liste : erreur", () => {
    expect(runImport("{pas du json", [])).toEqual({ kind: "error" });
    expect(runImport('{"a":1}', [])).toEqual({ kind: "error" });
    expect(runImport("[1]", [])).toEqual({ kind: "error" });
  });

  it("sans doublon : tout est ajouté à la suite des existants, ids tirés par l'horloge et l'aléa", () => {
    const text = exportPresets([preset(1, "Un", 20)]);
    const out = runImport(
      text,
      [preset(9, "Autre")],
      () => 1000,
      () => 0.5,
    );
    expect(out.kind).toBe("added");
    if (out.kind !== "added") return;
    expect(out.presets.map((p) => p.name)).toEqual(["Autre", "Un"]);
    expect(out.presets[1]?.id).toBe(1000.5);
    expect(out.presets[1]?.config.length).toBe(20);
  });

  it("un nom déjà présent (casse ignorée) : conflit avec doublons et nouveaux", () => {
    const text = exportPresets([preset(1, "mon"), preset(2, "Neuf")]);
    const out = runImport(text, [preset(9, "MON")]);
    expect(out.kind).toBe("conflict");
    if (out.kind !== "conflict") return;
    expect(out.plan.duplicates.map((p) => p.name)).toEqual(["mon"]);
    expect(out.plan.newOnly.map((p) => p.name)).toEqual(["Neuf"]);
  });
});

describe("isDroppableJson", () => {
  it("accepte application/json seulement (règle de l'origine)", () => {
    expect(isDroppableJson({ type: "application/json" })).toBe(true);
    expect(isDroppableJson({ type: "text/plain" })).toBe(false);
    expect(isDroppableJson({ type: "" })).toBe(false);
    expect(isDroppableJson(undefined)).toBe(false);
  });
});
