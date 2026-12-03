// Rôle : préréglages (schéma, enregistrement, export et import JSON, fusion des doublons, préréglages par défaut, détection de l'actif).
// Contrainte : format d'échange identique à l'oracle (l'origine (`origin/main`, v1.0.2, `1c6a2d4`), `GeneratorPanel.jsx:642-701`) ; fonctions pures, ids et dates injectés.
import * as z from "zod";
import {
  type ActiveSet,
  ActiveSetSchema,
  CONFIG_KEYS,
  type Config,
  ConfigSchema,
  DEFAULT_CONFIG,
  isPlainBag,
  parseConfig,
  syncChecksFromTokens,
} from "./config";
import defaultsJson from "./data/defaults.json";

/** Nom du fichier d'export (`GeneratorPanel.jsx:665`). */
export const EXPORT_FILENAME = "unknown_secret_presets.json";
export const EXPORT_MIME = "application/json";

/** Délai de remise à zéro de la triple confirmation « Effacer » (l.620-633). */
export const CLEAR_CONFIRM_RESET_MS = 3000;

export const PresetIdSchema = z.union([z.number(), z.string()]);
export type PresetId = z.infer<typeof PresetIdSchema>;

/** Préréglage tel qu'il est enregistré : `{ id, name, config (complète), activeSet }` (l.583-594). */
export const PresetSchema = z.object({
  id: PresetIdSchema,
  name: z.string(),
  activeSet: ActiveSetSchema.nullable(),
  config: ConfigSchema,
});
export type Preset = z.infer<typeof PresetSchema>;

/** Une entrée du fichier d'échange : `{ name, activeSet, configDiff }`, dans cet ordre (l.657-660). */
export const ExchangeEntrySchema = z.object({
  name: z.string(),
  activeSet: ActiveSetSchema.nullable(),
  configDiff: ConfigSchema.partial(),
});
export type ExchangeEntry = z.infer<typeof ExchangeEntrySchema>;

/** `activeSet` inconnu, absent ou illisible : `null` (l'oracle gardait la valeur brute, y compris `undefined`). */
function parseActiveSet(value: unknown): ActiveSet | null {
  const parsed = ActiveSetSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

// ---------------------------------------------------------------------------------------------
// Enregistrement
// ---------------------------------------------------------------------------------------------

/** Lit `usr_gen_presets` (l.134-141) : liste vide si absente ou illisible, entrées invalides écartées. */
export function readPresets(raw: string | null | undefined): Preset[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const out: Preset[] = [];
  for (const item of parsed) {
    if (!isPlainBag(item)) continue;
    const bag = item;
    const id = PresetIdSchema.safeParse(bag.id);
    if (!id.success || typeof bag.name !== "string") continue;
    out.push({
      id: id.data,
      name: bag.name,
      activeSet: parseActiveSet(bag.activeSet),
      config: parseConfig(bag.config),
    });
  }
  return out;
}

/** Forme écrite en stockage (l.322-324). */
export function serializePresets(presets: readonly Preset[]): string {
  return JSON.stringify(presets);
}

/** Identifiant d'un préréglage sauvegardé : l'horodatage (`Date.now()`, l.586). */
export function savedPresetId(now: number): number {
  return now;
}

/** Identifiant d'un préréglage importé : horodatage plus aléa (`Date.now() + Math.random()`, l.679). */
export function importedPresetId(now: number, random: number): number {
  return now + random;
}

/**
 * « Sauvegarder » (`saveCurrentAsPreset`, l.583-594) : le nom est rogné, un nom vide ne crée rien.
 * Le préréglage est ajouté à la fin.
 */
export function saveCurrentAsPreset(
  presets: readonly Preset[],
  name: string,
  config: Config,
  activeSet: ActiveSet | null,
  id: PresetId,
): { presets: Preset[]; created: Preset | null } {
  const trimmed = name.trim();
  if (!trimmed) return { presets: [...presets], created: null };
  const created: Preset = {
    id,
    name: trimmed,
    config: parseConfig(config),
    activeSet,
  };
  return { presets: [...presets, created], created };
}

/** Suppression d'un préréglage (`deletePreset`, l.615-619). */
export function deletePreset(presets: readonly Preset[], id: PresetId): Preset[] {
  return presets.filter((p) => p.id !== id);
}

/**
 * Triple confirmation de « Effacer » (`handleClearAllPresets`, l.620-633) : 0 normal, 1 « Sûr ? »,
 * 2 « VRAIMENT ? », puis effacement. L'interface remet le niveau à 0 après `CLEAR_CONFIRM_RESET_MS`.
 */
export function advanceClearConfirm(level: 0 | 1 | 2): { level: 0 | 1 | 2; cleared: boolean } {
  if (level === 0) return { level: 1, cleared: false };
  if (level === 1) return { level: 2, cleared: false };
  return { level: 0, cleared: true };
}

/** Application d'un préréglage (`loadPreset`, l.596-614) : cases resynchronisées depuis les jetons. */
export function applyPreset(preset: Preset): { config: Config; activeSet: ActiveSet | null } {
  return { config: syncChecksFromTokens(preset.config), activeSet: preset.activeSet };
}

// ---------------------------------------------------------------------------------------------
// Export
// ---------------------------------------------------------------------------------------------

/**
 * Clés de `config` qui diffèrent de `DEFAULT_CONFIG` (l.644-655). Les tableaux se comparent par
 * `JSON.stringify`, le reste par égalité stricte. Les clés sortent dans l'ordre de `config`.
 */
export function computeConfigDiff(config: Config): Partial<Config> {
  const diff: Record<string, unknown> = {};
  for (const key of Object.keys(config) as (keyof Config)[]) {
    const value = config[key];
    const base = DEFAULT_CONFIG[key];
    const different =
      Array.isArray(value) && Array.isArray(base)
        ? JSON.stringify(value) !== JSON.stringify(base)
        : value !== base;
    if (different) diff[key] = value;
  }
  return diff as Partial<Config>;
}

/** Entrée d'export d'un préréglage : `{ name, activeSet, configDiff }`. */
export function toExchangeEntry(preset: Preset): ExchangeEntry {
  return {
    name: preset.name,
    activeSet: preset.activeSet,
    configDiff: computeConfigDiff(preset.config),
  };
}

/**
 * Contenu du fichier d'export : `JSON.stringify(données, null, 2)` (l.661), identique à l'oracle
 * (mêmes clés, même ordre, même indentation, pas de retour à la ligne final).
 */
export function exportPresets(presets: readonly Preset[]): string {
  return JSON.stringify(presets.map(toExchangeEntry), null, 2);
}

// ---------------------------------------------------------------------------------------------
// Import
// ---------------------------------------------------------------------------------------------

/**
 * Raisons d'échec d'un import, là où l'oracle levait une exception puis `alert(t('import_failed'))` :
 * `invalid_json` (`JSON.parse` échoue), `not_array` (« Invalid format »), `invalid_entry` (entrée sans
 * nom texte : `item.name.toLowerCase` levait une `TypeError`).
 */
export type ImportError =
  | { code: "invalid_json" }
  | { code: "not_array" }
  | { code: "invalid_entry"; index: number };

export type Result<T, E> = { ok: true; value: T } | { ok: false; error: E };

/** Configuration reconstruite d'un `configDiff` : `{ ...DEFAULT_CONFIG, ...configDiff }`, champ invalide = défaut. */
export function rebuildConfig(configDiff: unknown): Config {
  return parseConfig(
    isPlainBag(configDiff) ? { ...DEFAULT_CONFIG, ...configDiff } : DEFAULT_CONFIG,
  );
}

/**
 * Lit le texte d'un fichier d'import (`processImportFile`, l.671-701). Tolère ce que l'oracle tolère :
 * clés en trop, `configDiff` absent, `activeSet` absent. Un fichier invalide rend une erreur typée.
 * `makeId` fournit l'identifiant de chaque entrée (production : `importedPresetId(Date.now(), Math.random())`).
 */
export function parseImport(text: string, makeId: () => PresetId): Result<Preset[], ImportError> {
  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, error: { code: "invalid_json" } };
  }
  if (!Array.isArray(data)) return { ok: false, error: { code: "not_array" } };
  const presets: Preset[] = [];
  for (const [index, item] of data.entries()) {
    const bag = isPlainBag(item) ? item : null;
    if (bag === null || typeof bag.name !== "string") {
      return { ok: false, error: { code: "invalid_entry", index } };
    }
    presets.push({
      id: makeId(),
      name: bag.name,
      activeSet: parseActiveSet(bag.activeSet),
      config: rebuildConfig(bag.configDiff),
    });
  }
  return { ok: true, value: presets };
}

/** Import sans doublon : tout est ajouté. Avec doublons : la modale propose Écraser ou Ignorer. */
export type ImportPlan =
  | { kind: "direct"; presets: Preset[] }
  | { kind: "conflict"; duplicates: Preset[]; newOnly: Preset[]; all: Preset[] };

/** Doublons par nom, sans tenir compte de la casse, contre les préréglages existants seulement (l.683-691). */
export function planImport(existing: readonly Preset[], incoming: readonly Preset[]): ImportPlan {
  const existingNames = new Set(existing.map((p) => p.name.toLowerCase()));
  const duplicates = incoming.filter((p) => existingNames.has(p.name.toLowerCase()));
  const newOnly = incoming.filter((p) => !existingNames.has(p.name.toLowerCase()));
  if (duplicates.length > 0) return { kind: "conflict", duplicates, newOnly, all: [...incoming] };
  return { kind: "direct", presets: [...existing, ...incoming] };
}

export type ImportResolution = "overwrite" | "skip" | "cancel";

/**
 * Issue d'un import en conflit (`handleImportOverwrite`, `handleImportSkip`, `handleImportCancel`, l.702-725) :
 * - `overwrite` : les existants de même nom (sans casse) sont retirés, puis `[...restants, ...doublons, ...nouveaux]` ;
 * - `skip` : seuls les nouveaux sont ajoutés ;
 * - `cancel` : rien ne change.
 */
export function resolveImport(
  existing: readonly Preset[],
  plan: Extract<ImportPlan, { kind: "conflict" }>,
  resolution: ImportResolution,
): Preset[] {
  if (resolution === "cancel") return [...existing];
  if (resolution === "skip") {
    return plan.newOnly.length > 0 ? [...existing, ...plan.newOnly] : [...existing];
  }
  const duplicateNames = new Set(plan.duplicates.map((d) => d.name.toLowerCase()));
  const kept = existing.filter((p) => !duplicateNames.has(p.name.toLowerCase()));
  return [...kept, ...plan.duplicates, ...plan.newOnly];
}

// ---------------------------------------------------------------------------------------------
// Préréglages par défaut et détection de l'actif
// ---------------------------------------------------------------------------------------------

/** Identifiant d'un préréglage par défaut : `def_` + nom en minuscules, hors a-z0-9 remplacé par `_` (l.268). */
export function defaultPresetId(name: string): string {
  return `def_${name.toLowerCase().replace(/[^a-z0-9]/g, "_")}`;
}

const DefaultsFileSchema = z.array(
  z.object({
    name: z.string(),
    activeSet: z.string().nullable(),
    configDiff: z.record(z.string(), z.unknown()),
  }),
);

/** Basic, Extended et Full, depuis `src/core/data/defaults.json` (l.260-277). Les noms ne se traduisent pas. */
export function buildDefaultPresets(raw: unknown = defaultsJson): Preset[] {
  return DefaultsFileSchema.parse(raw).map((p) => ({
    id: defaultPresetId(p.name),
    name: p.name,
    activeSet: parseActiveSet(p.activeSet),
    config: rebuildConfig(p.configDiff),
  }));
}

export const DEFAULT_PRESETS: readonly Preset[] = buildDefaultPresets();

/** Égalité de valeurs entre deux configurations, indépendante de l'ordre des clés. */
export function sameConfig(a: Config, b: Config): boolean {
  return CONFIG_KEYS.every((key) => JSON.stringify(a[key]) === JSON.stringify(b[key]));
}

/**
 * Préréglage actif (l.171-178) : le premier de `[...défauts, ...utilisateur]` dont le jeu actif et la
 * configuration sont identiques. Au premier lancement (`activeSet` à `null`, configuration par défaut)
 * rien ne correspond : « Extended » n'est pas allumé (Q6, comportement d'origine).
 */
export function findActivePresetId(
  defaults: readonly Preset[],
  userPresets: readonly Preset[],
  config: Config,
  activeSet: ActiveSet | null,
): PresetId | null {
  const match = [...defaults, ...userPresets].find(
    (p) => p.activeSet === activeSet && sameConfig(p.config, config),
  );
  return match ? match.id : null;
}

/** Le fichier d'échange complet : une liste d'entrées. */
export const ExchangeFileSchema = z.array(ExchangeEntrySchema);
