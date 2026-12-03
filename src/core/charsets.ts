// Rôle : jeux de caractères emboîtés, liste d'interdits Unicode, construction du jeu de points de code.
// Contrainte : l'ordre des éléments est celui de l'oracle (il fixe l'indexation de l'aléa) ; ne pas réordonner.
import * as z from "zod";
import denylistData from "./data/unicode_denylist.json";

export const CHAR_SETS = {
  uppercase: "ABCDEFGHIJKLMNOPQRSTUVWXYZ",
  lowercase: "abcdefghijklmnopqrstuvwxyz",
  numbers: "0123456789",
  symbols: "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~",
  commonSymbols: "!@#$%^&*?",
} as const;

/** Jeux emboîtés, du plus petit au plus grand : chacun contient tous ceux qui le précèdent. */
export const HIERARCHY = [
  "alphanums",
  "ascii",
  "ascii_extended",
  "symbols_set",
  "active_languages",
  "emojis",
  "all_unicode",
] as const;

export type HierarchyId = (typeof HIERARCHY)[number];

const DenylistSchema = z.object({
  denylist: z.array(z.object({ start: z.number().int(), end: z.number().int() })),
});

const DENYLIST_RANGES = DenylistSchema.parse(denylistData).denylist;

/** Recherche binaire : le point de code est-il dans une plage interdite (O(log N)) ? */
export function isInDenyList(codePoint: number): boolean {
  let low = 0;
  let high = DENYLIST_RANGES.length - 1;
  while (low <= high) {
    const mid = Math.floor((low + high) / 2);
    const entry = DENYLIST_RANGES[mid] as { start: number; end: number };
    if (codePoint >= entry.start && codePoint <= entry.end) return true;
    if (codePoint < entry.start) high = mid - 1;
    else low = mid + 1;
  }
  return false;
}

/** Cache des grandes plages (plus de 1000 points de code), comme l'oracle. */
const rangeCache = new Map<string, string[]>();

function addSafeRange(start: number, end: number): string[] {
  const cacheKey = `${start}-${end}`;
  const cached = rangeCache.get(cacheKey);
  if (cached) return cached;
  const local: string[] = [];
  for (let i = start; i <= end; i++) {
    if (!isInDenyList(i)) local.push(String.fromCodePoint(i));
  }
  if (end - start > 1000) rangeCache.set(cacheKey, local);
  return local;
}

export interface BuildCharsetParams {
  tokens?: readonly string[];
  excludeChars?: string;
  includeChars?: string;
}

/**
 * Construit le jeu (un élément = un point de code), sans doublon, dans l'ordre de l'oracle :
 * cases individuelles, puis niveaux de la hiérarchie jusqu'au plus haut jeton, puis ajouts,
 * puis exclusions.
 */
export function buildCharset({
  tokens = [],
  excludeChars = "",
  includeChars = "",
}: BuildCharsetParams): string[] {
  const pool: string[] = [];
  const push = (items: Iterable<string>) => {
    for (const c of items) pool.push(c);
  };

  let maxLevel = -1;
  for (const token of tokens) {
    const level = (HIERARCHY as readonly string[]).indexOf(token);
    if (level > maxLevel) maxLevel = level;
  }

  if (tokens.includes("lowercase")) push(CHAR_SETS.lowercase);
  if (tokens.includes("uppercase")) push(CHAR_SETS.uppercase);
  if (tokens.includes("numbers")) push(CHAR_SETS.numbers);
  if (tokens.includes("basic_symbols")) push(CHAR_SETS.commonSymbols);
  if (tokens.includes("advanced_symbols")) {
    const known = new Set(
      CHAR_SETS.lowercase + CHAR_SETS.uppercase + CHAR_SETS.numbers + CHAR_SETS.commonSymbols,
    );
    push(addSafeRange(0x0000, 0x007f).filter((c) => !known.has(c)));
  }

  if (maxLevel >= 0) push(CHAR_SETS.lowercase + CHAR_SETS.uppercase + CHAR_SETS.numbers);
  if (maxLevel >= 1) push(addSafeRange(0x0000, 0x007f));
  if (maxLevel >= 2) {
    push(addSafeRange(0x0080, 0x00ff)); // Latin-1 Supplement
    push(addSafeRange(0x0100, 0x017f)); // Latin Extended-A
    push(addSafeRange(0x0180, 0x024f)); // Latin Extended-B
  }
  if (maxLevel >= 3) {
    push(addSafeRange(0x2000, 0x206f)); // Ponctuation
    push(addSafeRange(0x20a0, 0x20cf)); // Monnaies
    push(addSafeRange(0x2100, 0x214f)); // Lettres
    push(addSafeRange(0x2190, 0x21ff)); // Flèches
    push(addSafeRange(0x2200, 0x22ff)); // Maths
  }
  if (maxLevel >= 4) {
    push(addSafeRange(0x0370, 0x03ff)); // Grec
    push(addSafeRange(0x0400, 0x04ff)); // Cyrillique
    push(addSafeRange(0x0530, 0x058f)); // Arménien
    push(addSafeRange(0x0590, 0x05ff)); // Hébreu
    push(addSafeRange(0x0600, 0x06ff)); // Arabe
  }
  if (maxLevel >= 5) push(addSafeRange(0x1f300, 0x1faff));
  if (maxLevel >= 6) {
    push(addSafeRange(0x0001, 0xd7ff));
    push(addSafeRange(0xe000, 0xfffd));
  }

  if (includeChars) push(Array.from(includeChars));

  let result = pool;
  if (excludeChars) {
    const excludeSet = new Set(Array.from(excludeChars));
    result = pool.filter((c) => !excludeSet.has(c));
  }
  return Array.from(new Set(result));
}

let charsetSizesCache: Record<HierarchyId, number> | null = null;

/** Taille exacte de chaque jeu de la hiérarchie (calculée une fois). */
export function getCharsetSizes(): Record<HierarchyId, number> {
  if (charsetSizesCache) return charsetSizesCache;
  const sizes = {} as Record<HierarchyId, number>;
  for (const token of HIERARCHY) sizes[token] = buildCharset({ tokens: [token] }).length;
  charsetSizesCache = sizes;
  return sizes;
}
