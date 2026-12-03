// Rôle : configuration du générateur (schéma Zod, défauts, lecture tolérante) et règles d'édition de l'écran Configuration.
// Contrainte : fonctions pures, sans DOM ; chaque règle reprend l'origine (`origin/main`, v1.0.2, `1c6a2d4`), `GeneratorPanel.jsx` (référence de ligne en commentaire).
import * as z from "zod";

/** Jeux emboîtés, du plus petit au plus grand (`GeneratorPanel.jsx:327`) : chacun inclut ceux de gauche. */
export const SETS_ORDER = [
  "ascii_extended",
  "symbols_set",
  "active_languages",
  "emojis",
  "all_unicode",
] as const;

/** Jeu actif : un des cinq jeux emboîtés, ou `ascii` (les cinq cases cochées). `null` = rien d'allumé. */
export const ActiveSetSchema = z.enum(["ascii", ...SETS_ORDER]);
export type ActiveSet = z.infer<typeof ActiveSetSchema>;
export type NestedSet = (typeof SETS_ORDER)[number];

/** Les cinq cases ASCII et le jeton de jeu qu'elles produisent (`handleCheckboxToggle`, `GeneratorPanel.jsx:524-548`). */
export const ASCII_CHECKS = [
  { field: "lower", token: "lowercase" },
  { field: "upper", token: "uppercase" },
  { field: "numbers", token: "numbers" },
  { field: "basic", token: "basic_symbols" },
  { field: "advanced", token: "advanced_symbols" },
] as const;
export type CheckField = (typeof ASCII_CHECKS)[number]["field"];

/** Nombre de caractères annoncé par l'infobulle de chaque case (`GeneratorPanel.jsx:1575-1579`). */
export const CHECK_CHAR_COUNTS: Record<CheckField, number> = {
  lower: 26,
  upper: 26,
  numbers: 10,
  basic: 9,
  advanced: 24,
};

/** Stade de la pomme de chaque jeu (`GeneratorPanel.jsx:1658-1666`) ; le groupe ASCII est au stade 1. */
export const SET_APPLE_STAGE: Record<NestedSet, 0 | 2 | 3 | 4> = {
  ascii_extended: 0,
  symbols_set: 2,
  active_languages: 2,
  emojis: 3,
  all_unicode: 4,
};
export const ASCII_GROUP_APPLE_STAGE = 1;

/** Schéma de la configuration : toutes les clés de `DEFAULT_CONFIG` (`GeneratorPanel.jsx:78-99`). */
export const ConfigSchema = z.object({
  length: z.number().int(),
  tokens: z.array(z.string()),
  exclude: z.string(),
  include: z.string(),
  ensureCommon: z.boolean(),
  maxPossible: z.number().int(),
  randomLength: z.boolean(),
  lengthDeviation: z.number(),
  ensureMinAscii: z.boolean(),
  minAsciiPercent: z.number(),
  customCharset: z.string(),
  standardCharsetDisabled: z.boolean(),
  customWeight: z.number(),
  isPostQuantum: z.boolean(),
  /** `null` = mode longueur, un nombre = mode octets. */
  targetByteSize: z.number().int().nullable(),
  lower: z.boolean(),
  upper: z.boolean(),
  numbers: z.boolean(),
  basic: z.boolean(),
  advanced: z.boolean(),
});
export type Config = z.infer<typeof ConfigSchema>;

/** Mêmes noms, mêmes valeurs, même ordre que l'oracle. Premier lancement : mode octets 72. */
export const DEFAULT_CONFIG: Config = {
  length: 50,
  tokens: ["lowercase", "uppercase", "numbers", "basic_symbols", "advanced_symbols"],
  exclude: "",
  include: "",
  ensureCommon: true,
  maxPossible: 128,
  randomLength: false,
  lengthDeviation: 5,
  ensureMinAscii: false,
  minAsciiPercent: 5,
  customCharset: "",
  standardCharsetDisabled: false,
  customWeight: 0,
  isPostQuantum: false,
  targetByteSize: 72,
  lower: true,
  upper: true,
  numbers: true,
  basic: true,
  advanced: true,
};

export const CONFIG_KEYS = Object.keys(DEFAULT_CONFIG) as (keyof Config)[];

/** Copie profonde d'une configuration (le tableau `tokens` n'est jamais partagé). */
export function cloneConfig(config: Config): Config {
  return { ...config, tokens: [...config.tokens] };
}

/** Une configuration neuve aux valeurs par défaut. */
export function defaultConfig(): Config {
  return cloneConfig(DEFAULT_CONFIG);
}

/** Objet simple (ni `null`, ni tableau) : un tableau n'a pas de champs à lire (`length` n'est pas une clé de configuration). */
export function isPlainBag(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/**
 * Lecture tolérante : même effet que `{ ...DEFAULT_CONFIG, ...saved }` (`GeneratorPanel.jsx:114`),
 * sauf qu'un champ du mauvais type retombe sur son défaut au lieu d'être gardé tel quel.
 * Les clés inconnues sont écartées. Les clés sortent dans l'ordre de `DEFAULT_CONFIG`.
 */
export function parseConfig(input: unknown): Config {
  const out: Record<string, unknown> = {};
  const source = isPlainBag(input) ? input : {};
  for (const key of CONFIG_KEYS) {
    const parsed = ConfigSchema.shape[key].safeParse(source[key]);
    out[key] = parsed.success ? parsed.data : DEFAULT_CONFIG[key];
  }
  return cloneConfig(out as Config);
}

/** `localStorage.usr_gen_params` : `{ config, activeSet }` (`GeneratorPanel.jsx:110-132`). */
export type SavedParams = { config: Config; activeSet: ActiveSet | null };

/**
 * Lit la valeur brute enregistrée. Absente ou illisible : défauts, jeu `null`.
 * `activeSet` inconnu : `null` (l'oracle gardait la chaîne, sans effet visible).
 */
export function readSavedParams(raw: string | null | undefined): SavedParams {
  let parsed: unknown = null;
  if (raw) {
    try {
      parsed = JSON.parse(raw);
    } catch {
      parsed = null;
    }
  }
  const bag = isPlainBag(parsed) ? parsed : {};
  const set = ActiveSetSchema.safeParse(bag.activeSet);
  return { config: parseConfig(bag.config), activeSet: set.success ? set.data : null };
}

/** Forme écrite en stockage (`GeneratorPanel.jsx:311-317`). */
export function serializeSavedParams(params: SavedParams): string {
  return JSON.stringify({ config: params.config, activeSet: params.activeSet });
}

// ---------------------------------------------------------------------------------------------
// Jeu actif
// ---------------------------------------------------------------------------------------------

/** Rang dans la hiérarchie ; -1 pour `null` et `ascii` (`SETS_ORDER.indexOf`). */
export function setRank(activeSet: ActiveSet | null): number {
  return activeSet === null ? -1 : (SETS_ORDER as readonly string[]).indexOf(activeSet);
}

/** `true` si le jeu actif est un des cinq jeux emboîtés (`activeSet && SETS[activeSet]`, l.1575-1585). */
export function isNestedSet(activeSet: ActiveSet | null): activeSet is NestedSet {
  return setRank(activeSet) >= 0;
}

/** Statut visuel d'un jeu (`isSetHighlighted`, l.366-381) : actif, inclus par le survol, enfant de l'actif. */
export function setHighlight(
  setKey: NestedSet,
  activeSet: ActiveSet | null,
  hoveredSet: NestedSet | null,
): "active" | "included" | "child" | null {
  const setIndex = SETS_ORDER.indexOf(setKey);
  const activeIndex = setRank(activeSet);
  const hoveredIndex = hoveredSet ? SETS_ORDER.indexOf(hoveredSet) : -1;
  if (activeSet === setKey) return "active";
  if (hoveredSet && setIndex < hoveredIndex) return "included";
  if (setIndex < activeIndex) return "child";
  return null;
}

/** Pourcentage de « Tout Unicode » affiché sur chaque jeu (`GeneratorPanel.jsx:1602`). */
export function formatSetPercent(setSize: number, allUnicodeSize: number): string {
  const all = allUnicodeSize || 1;
  const pct = all > 0 ? (setSize / all) * 100 : 0;
  return pct < 0.01 ? "<0.01%" : pct >= 99.99 ? "100%" : `${pct.toFixed(2)}%`;
}

/** « Garantir ASCII » n'est proposé qu'avec Emojis ou Tout Unicode (l.1846). */
export function canGuaranteeAscii(activeSet: ActiveSet | null): boolean {
  return activeSet === "emojis" || activeSet === "all_unicode";
}

/** Les emojis ne sont comptés que si le jeu actif est au moins `emojis` (`GeneratorPanel.jsx:1087`). */
export function emojiStatsEnabled(activeSet: ActiveSet | null): boolean {
  return setRank(activeSet) >= SETS_ORDER.indexOf("emojis");
}

/**
 * Compatibilité Unicode en risque (carte jaune) : jeu standard actif et jeu strictement au-delà
 * d'ASCII étendu (`GeneratorPanel.jsx:1090`).
 */
export function hasUnicodeCompatRisk(
  activeSet: ActiveSet | null,
  standardCharsetDisabled: boolean,
): boolean {
  return (
    standardCharsetDisabled !== true && setRank(activeSet) > SETS_ORDER.indexOf("ascii_extended")
  );
}

// ---------------------------------------------------------------------------------------------
// Tokens et cases
// ---------------------------------------------------------------------------------------------

/** Jetons construits depuis l'état des cinq cases, dans l'ordre fixe (`handleCheckboxToggle`, l.536-542). */
export function tokensFromChecks(checks: Pick<Config, CheckField>): string[] {
  return ASCII_CHECKS.filter(({ field }) => checks[field]).map(({ token }) => token);
}

const HIGH_SET_TOKENS = [
  "ascii",
  "ascii_extended",
  "symbols_set",
  "active_languages",
  "emojis",
  "all_unicode",
];

/**
 * Cases déduites des jetons, à l'application d'un préréglage (`loadPreset`, l.596-614) :
 * un jeu élevé ou `alphanums` allume tout ce qu'il contient, sinon chaque case suit son jeton.
 */
export function checksFromTokens(tokens: readonly string[]): Pick<Config, CheckField> {
  const hasHighSet = tokens.some((t) => HIGH_SET_TOKENS.includes(t));
  const hasAlphanum = tokens.includes("alphanums");
  return {
    lower: hasHighSet || hasAlphanum || tokens.includes("lowercase"),
    upper: hasHighSet || hasAlphanum || tokens.includes("uppercase"),
    numbers: hasHighSet || hasAlphanum || tokens.includes("numbers"),
    basic: hasHighSet || tokens.includes("basic_symbols"),
    advanced: hasHighSet || tokens.includes("advanced_symbols"),
  };
}

/** Configuration d'un préréglage chargé : cases resynchronisées depuis ses jetons. */
export function syncChecksFromTokens(config: Config): Config {
  return { ...cloneConfig(config), ...checksFromTokens(config.tokens) };
}

export type ConfigState = { config: Config; activeSet: ActiveSet | null };

/**
 * Coche ou décoche une case ASCII (`handleCheckboxToggle`, l.524-548) : les jetons sont reconstruits
 * des cases, et les cinq cases cochées valent le jeu `ascii` (sinon aucun jeu).
 * Cocher une case alors qu'un jeu étendu est actif fait perdre ce jeu (comportement d'origine).
 */
export function toggleCheck(state: ConfigState, field: CheckField): ConfigState {
  const next: Config = { ...cloneConfig(state.config), [field]: !state.config[field] };
  const isAscii = next.lower && next.upper && next.numbers && next.basic && next.advanced;
  next.tokens = tokensFromChecks(next);
  return { config: next, activeSet: isAscii ? "ascii" : null };
}

/**
 * Clic sur un jeu emboîté (`handleSetChange`, l.488-523). Recliquer sur le jeu actif le désélectionne
 * et revient aux cinq cases ASCII, jeu standard réactivé, « Garantir ASCII » coupé.
 */
export function selectSet(state: ConfigState, setId: ActiveSet): ConfigState {
  const { config, activeSet } = state;
  if (setId === activeSet) {
    return {
      activeSet: null,
      config: {
        ...cloneConfig(config),
        lower: true,
        upper: true,
        numbers: true,
        basic: true,
        advanced: true,
        tokens: ASCII_CHECKS.map(({ token }) => token),
        standardCharsetDisabled: false,
        ensureMinAscii: false,
      },
    };
  }
  const next: Config = {
    ...cloneConfig(config),
    // `SETS[setId]` n'existe que pour les cinq jeux emboîtés : son jeton est son propre nom.
    tokens: isNestedSet(setId) ? [setId] : [...config.tokens],
    standardCharsetDisabled: false,
  };
  if (!canGuaranteeAscii(setId)) next.ensureMinAscii = false;
  if (isNestedSet(setId)) {
    next.lower = true;
    next.upper = true;
    next.numbers = true;
    next.basic = true;
    next.advanced = true;
  }
  return { config: next, activeSet: setId };
}

/** Réinitialisation (`handleResetConfig`, l.634-639) : défauts et jeu `ascii` (= préréglage « Extended »). */
export function resetConfig(): ConfigState {
  return { config: defaultConfig(), activeSet: "ascii" };
}

// ---------------------------------------------------------------------------------------------
// Longueur, maximum, octets, curseur
// ---------------------------------------------------------------------------------------------

/** `parseInt(raw, 10)` de l'oracle ; `null` si `NaN`. */
function parseIntOrNull(raw: string | number): number | null {
  const n = typeof raw === "number" ? Math.trunc(raw) : Number.parseInt(raw, 10);
  return Number.isNaN(n) ? null : n;
}

/** Longueur minimale avec « Assurer la compatibilité » (un caractère par classe, l.553, 568 et 1532). */
export const MIN_LENGTH_COMPAT = 4;

/**
 * Édition de la longueur (`handleLengthChange`, l.564-577) : entier > 0, minimum 4 si la compatibilité
 * est active, maximum relevé si la longueur le dépasse, sortie du mode octets. Saisie invalide : inchangé.
 */
export function editLength(config: Config, raw: string | number): Config {
  let val = parseIntOrNull(raw);
  if (val === null || val <= 0) return config;
  if (config.ensureCommon && val < MIN_LENGTH_COMPAT) val = MIN_LENGTH_COMPAT;
  return {
    ...config,
    length: val,
    maxPossible: Math.max(config.maxPossible, val),
    targetByteSize: null,
  };
}

/**
 * Édition du maximum (`handleMaxChange`, l.549-563) : entier > 0, minimum 4 si la compatibilité est
 * active, longueur réduite au maximum (jamais sous 4 avec la compatibilité), sortie du mode octets.
 */
export function editMax(config: Config, raw: string | number): Config {
  let val = parseIntOrNull(raw);
  if (val === null || val <= 0) return config;
  if (config.ensureCommon && val < MIN_LENGTH_COMPAT) val = MIN_LENGTH_COMPAT;
  let length = Math.min(config.length, val);
  if (config.ensureCommon && length < MIN_LENGTH_COMPAT) length = MIN_LENGTH_COMPAT;
  return { ...config, maxPossible: val, length, targetByteSize: null };
}

/**
 * Cible en octets saisie dans la jauge (`EntropyMeter.jsx:130-134`) puis `handleByteChange` (l.578-581) :
 * entier > 0 active le mode octets avec cette cible. Saisie invalide : inchangé.
 */
export function setByteTarget(config: Config, raw: string | number): Config {
  const val = parseIntOrNull(raw);
  if (val === null || val <= 0) return config;
  return { ...config, targetByteSize: val };
}

/** Plafond Bcrypt en octets : le bouton « Limiter à 72 octets » active le mode octets avec cette cible. */
export const BCRYPT_LIMIT = 72;
export function limitToBcrypt(config: Config): Config {
  return setByteTarget(config, BCRYPT_LIMIT);
}

/** Bornes du curseur (`GeneratorPanel.jsx:1532-1533`). */
export function sliderBounds(config: Pick<Config, "ensureCommon" | "maxPossible">): {
  min: number;
  max: number;
} {
  return { min: config.ensureCommon ? MIN_LENGTH_COMPAT : 1, max: config.maxPossible };
}

/**
 * Pendant le glisser (`onChange`, l.1534-1541) : si on était en mode octets, on repasse en mode
 * longueur avec la valeur du curseur. Sinon la configuration ne bouge pas (génération au relâchement).
 */
export function sliderDrag(config: Config, value: number): Config {
  return config.targetByteSize !== null
    ? { ...config, length: value, targetByteSize: null }
    : config;
}

/** Au relâchement (`onAfterChange`, l.1542-1544) : la longueur est validée, mode longueur. */
export function sliderRelease(config: Config, value: number): Config {
  return { ...config, length: value, targetByteSize: null };
}

/** « Assurer la compatibilité » (l.1764-1768) : en l'activant, une longueur sous 4 passe à 4. */
export function setEnsureCommon(config: Config, enabled: boolean): Config {
  return {
    ...config,
    ensureCommon: enabled,
    length: enabled && config.length < MIN_LENGTH_COMPAT ? MIN_LENGTH_COMPAT : config.length,
  };
}

/**
 * Plage de la longueur aléatoire (`passwordGen.js:333-343`) : [⌊L·(1-d)⌋, L], plancher 1.
 * Sans longueur aléatoire, ou écart nul, la plage se réduit à `length`.
 */
export function randomLengthRange(
  length: number,
  deviationPercent: number,
  randomLength: boolean,
): { min: number; max: number } {
  if (randomLength && deviationPercent > 0) {
    const minLen = Math.floor(length * (1 - deviationPercent / 100));
    const safeMin = Math.max(1, minLen);
    if (length - safeMin + 1 > 0) return { min: safeMin, max: length };
  }
  return { min: length, max: length };
}

// ---------------------------------------------------------------------------------------------
// Pourcentages, jeu personnalisé
// ---------------------------------------------------------------------------------------------

export type PercentField = "lengthDeviation" | "minAsciiPercent" | "customWeight";

/** Édition d'un pourcentage (l.1715-1721, 1866-1872, 1972-1978) : entier de 0 à 100, sinon inchangé. */
export function editPercent(config: Config, field: PercentField, raw: string | number): Config {
  const val = parseIntOrNull(raw);
  if (val === null || val < 0 || val > 100) return config;
  return { ...config, [field]: val };
}

/** Saisie du jeu personnalisé (l.1911-1925) : non vide = jeu standard désactivé ; vide = tout remis à zéro. */
export function editCustomCharset(config: Config, value: string): Config {
  return value
    ? { ...config, customCharset: value, standardCharsetDisabled: true }
    : { ...config, customCharset: "", standardCharsetDisabled: false, customWeight: 0 };
}

/** Interrupteur « Inclure les caractères standards » (l.1940-1946) : l'éteindre efface le jeu actif. */
export function setStandardCharsetEnabled(state: ConfigState, enabled: boolean): ConfigState {
  return {
    config: { ...state.config, standardCharsetDisabled: !enabled },
    activeSet: enabled ? state.activeSet : null,
  };
}

/** Interrupteur « Augmenter prob. personnalisée » (l.1956) : 5 % à l'allumage, 0 à l'extinction. */
export function setCustomWeightEnabled(config: Config, enabled: boolean): Config {
  return { ...config, customWeight: enabled ? 5 : 0 };
}

/** Poids affiché (`config.customWeight || 5`, l.1967 et 1989). */
export function displayedCustomWeight(config: Pick<Config, "customWeight">): number {
  return config.customWeight || 5;
}

/** Le libellé passe à « Ajouter des caractères » quand le jeu standard reste actif (l.1897). */
export function isAddingCharsMode(
  config: Pick<Config, "customCharset" | "standardCharsetDisabled">,
): boolean {
  return !config.standardCharsetDisabled && Boolean(config.customCharset);
}

// ---------------------------------------------------------------------------------------------
// Obligatoires et interdits
// ---------------------------------------------------------------------------------------------

/**
 * Caractères à la fois obligatoires et interdits (`getConflictChars`, l.459-464), par point de code,
 * sans doublon, dans l'ordre de « obligatoires ». Un des deux champs vide : aucun conflit.
 */
export function findConflictChars(include: string, exclude: string): string[] {
  if (!include || !exclude) return [];
  const excludeSet = new Set(exclude);
  return [...new Set(include)].filter((c) => excludeSet.has(c));
}

/**
 * « Supprimer le doublon » du champ obligatoires (l.2021-2022) : retire ce qui est interdit.
 * Découpe `split("")` par unité UTF-16, comme l'oracle (un emoji en conflit n'est donc pas retiré : Q14).
 */
export function removeConflictFromInclude(config: Config): Config {
  const excludeSet = new Set(config.exclude);
  const include = config.include
    .split("")
    .filter((c) => !excludeSet.has(c))
    .join("");
  return { ...config, include };
}

/** « Supprimer le doublon » du champ interdits (l.2075-2076), même découpe par unité UTF-16. */
export function removeConflictFromExclude(config: Config): Config {
  const includeSet = new Set(config.include);
  const exclude = config.exclude
    .split("")
    .filter((c) => !includeSet.has(c))
    .join("");
  return { ...config, exclude };
}

// ---------------------------------------------------------------------------------------------
// Entrées du générateur
// ---------------------------------------------------------------------------------------------

/** Groupes de cases transmis au générateur (`activeGroups`, `GeneratorPanel.jsx:431-436`). */
export type ActiveGroups = {
  lower: boolean;
  upper: boolean;
  numbers: boolean;
  symbols: false | ("basic" | "advanced")[];
};

/** Symboles de base prioritaires sur les avancés ; ni l'un ni l'autre = `false`. */
export function buildActiveGroups(
  config: Pick<Config, "lower" | "upper" | "numbers" | "basic" | "advanced">,
): ActiveGroups {
  return {
    lower: config.lower,
    upper: config.upper,
    numbers: config.numbers,
    symbols: config.basic ? ["basic"] : config.advanced ? ["advanced"] : false,
  };
}
