// Rôle : enchaînement d'un import de préréglages (texte du fichier vers erreur, ajout direct ou conflit) et règle d'acceptation d'un fichier déposé.
// Contrainte : toute la logique est celle du cœur (`parseImport`, `planImport`) ; ce fichier n'ajoute que le branchement et la règle de type de l'origine.
import { type ImportPlan, importedPresetId, type Preset, parseImport, planImport } from "@/core";

export type ImportOutcome =
  | { kind: "error" }
  | { kind: "added"; presets: Preset[] }
  | { kind: "conflict"; plan: Extract<ImportPlan, { kind: "conflict" }> };

/** Lit le texte d'un fichier d'import : erreur, nouvelle liste (sans doublon) ou conflit à arbitrer. */
export function runImport(
  text: string,
  existing: readonly Preset[],
  now: () => number = Date.now,
  random: () => number = Math.random,
): ImportOutcome {
  const parsed = parseImport(text, () => importedPresetId(now(), random()));
  if (!parsed.ok) return { kind: "error" };
  const plan = planImport(existing, parsed.value);
  return plan.kind === "direct"
    ? { kind: "added", presets: plan.presets }
    : { kind: "conflict", plan };
}

/** Règle d'origine du glisser-déposer : seul un fichier de type `application/json` est pris, le reste est ignoré sans bruit. */
export function isDroppableJson(file: { type: string } | null | undefined): boolean {
  return file?.type === "application/json";
}
