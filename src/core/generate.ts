// Rôle : génération du mot de passe (mode longueur et mode octets), aléa injecté, ordre des tirages de l'oracle.
// Contrainte : l'ordre des tirages est figé (il est prouvé identique à l'oracle) ; rend la main tous les 10 000 caractères.
import { CHAR_SETS } from "./charsets";
import { computeEntropy } from "./entropy";
import type { RandomInt } from "./random";

export interface ActiveGroups {
  lower?: boolean;
  upper?: boolean;
  numbers?: boolean;
  /** `false` : aucun ; `['basic']` ou `true` : symboles courants ; autre liste : tous les symboles ASCII. */
  symbols?: boolean | readonly string[];
}

export interface GenerateParams {
  length?: number;
  charset?: string | readonly string[];
  mandatoryChars?: string;
  ensureRobustness?: boolean;
  randomizeLength?: boolean;
  lengthDeviation?: number;
  ensureMinAscii?: boolean;
  minAsciiPercent?: number;
  /** Mode octets : la longueur est ignorée, la taille UTF-8 cible fait foi. */
  targetByteSize?: number | null;
  activeGroups?: ActiveGroups;
  /**
   * Caractères interdits (C1) : jamais dans le résultat. Ils sont retirés du jeu, des classes
   * de robustesse, du ratio ASCII et des caractères obligatoires (l'interdit gagne, Q11).
   */
  excludeChars?: string;
}

export interface GenerateResult {
  password: string;
  entropy: number;
  /** Absent si le jeu est vide ou à partir de 50 000 caractères (comme l'oracle). */
  combinations?: bigint;
}

/** Taille UTF-8 d'un point de code. */
export function charByteSize(char: string): number {
  const code = char.codePointAt(0) as number;
  if (code <= 0x7f) return 1;
  if (code <= 0x7ff) return 2;
  if (code <= 0xffff) return 3;
  return 4;
}

const yieldToUi = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/** Classes de robustesse sans caractère interdit ; une classe entièrement interdite disparaît. */
function robustnessSets(groups: ActiveGroups, forbidden: ReadonlySet<string>): string[][] {
  return rawRobustnessSets(groups)
    .map((set) => (forbidden.size === 0 ? set : set.filter((c) => !forbidden.has(c))))
    .filter((set) => set.length > 0);
}

function rawRobustnessSets(groups: ActiveGroups): string[][] {
  const sets: string[][] = [];
  if (groups.lower) sets.push(Array.from(CHAR_SETS.lowercase));
  if (groups.upper) sets.push(Array.from(CHAR_SETS.uppercase));
  if (groups.numbers) sets.push(Array.from(CHAR_SETS.numbers));
  if (groups.symbols) {
    const useBasic = Array.isArray(groups.symbols)
      ? groups.symbols.includes("basic")
      : groups.symbols;
    sets.push(Array.from(useBasic ? CHAR_SETS.commonSymbols : CHAR_SETS.symbols));
  }
  return sets;
}

export async function generatePassword(
  {
    length = 16,
    charset: charsetParam = [],
    mandatoryChars = "",
    ensureRobustness = false,
    randomizeLength = false,
    lengthDeviation = 5,
    ensureMinAscii = false,
    minAsciiPercent = 5,
    targetByteSize = null,
    activeGroups = { lower: true, upper: true, numbers: true, symbols: true },
    excludeChars = "",
  }: GenerateParams,
  rng: RandomInt,
): Promise<GenerateResult> {
  const forbidden: ReadonlySet<string> = new Set(Array.from(excludeChars));
  const rawCharset: readonly string[] =
    typeof charsetParam === "string" ? Array.from(charsetParam) : charsetParam;
  const charset = forbidden.size === 0 ? rawCharset : rawCharset.filter((c) => !forbidden.has(c));
  const mandatory =
    forbidden.size === 0
      ? Array.from(mandatoryChars)
      : Array.from(mandatoryChars).filter((c) => !forbidden.has(c));

  if (!charset || charset.length === 0) return { password: "", entropy: 0 };

  // --- Mode octets ---
  if (targetByteSize !== null && targetByteSize > 0) {
    let currentBytes = 0;
    const buffer: string[] = [];
    const requiredChars: string[] = [];

    requiredChars.push(...mandatory);
    if (ensureRobustness) {
      for (const set of robustnessSets(activeGroups, forbidden)) {
        requiredChars.push(set[rng(set.length)] as string);
      }
    }
    for (const char of requiredChars) {
      const size = charByteSize(char);
      if (currentBytes + size <= targetByteSize) {
        buffer.push(char);
        currentBytes += size;
      }
    }

    let iterBytes = 0;
    while (currentBytes < targetByteSize) {
      if (++iterBytes % 10000 === 0) await yieldToUi();
      const remaining = targetByteSize - currentBytes;
      const validPool =
        remaining < 4 ? charset.filter((c) => charByteSize(c) <= remaining) : charset;
      if (validPool.length === 0) break;
      const char = validPool[rng(validPool.length)] as string;
      buffer.push(char);
      currentBytes += charByteSize(char);
    }

    // Fisher-Yates
    for (let i = buffer.length - 1; i > 0; i--) {
      const j = rng(i + 1);
      [buffer[i], buffer[j]] = [buffer[j] as string, buffer[i] as string];
    }

    const { entropy, combinations } = computeEntropy(charset.length, buffer.length);
    return { password: buffer.join(""), entropy, combinations };
  }

  // --- Mode longueur ---
  length = Number(length);

  let actualLength = length;
  if (randomizeLength && lengthDeviation > 0) {
    const minLen = Math.floor(length * (1 - lengthDeviation / 100));
    const safeMin = Math.max(1, minLen);
    const range = length - safeMin + 1;
    if (range > 0) actualLength = safeMin + rng(range);
  }

  const buffer = new Array<string>(actualLength);
  const charsetLen = charset.length;

  for (let i = 0; i < actualLength; i++) {
    buffer[i] = charset[rng(charsetLen)] as string;
    if (i > 0 && i % 10000 === 0) await yieldToUi();
  }

  let requiredChars: string[] = [];
  requiredChars.push(...mandatory);

  if (ensureRobustness) {
    for (const set of robustnessSets(activeGroups, forbidden)) {
      requiredChars.push(set[rng(set.length)] as string);
    }
  }

  if (ensureMinAscii && minAsciiPercent > 0) {
    const targetAsciiCount = Math.ceil(actualLength * (minAsciiPercent / 100));
    const asciiPool = Array.from(
      CHAR_SETS.lowercase + CHAR_SETS.uppercase + CHAR_SETS.numbers + CHAR_SETS.symbols,
    ).filter((c) => !forbidden.has(c));
    if (asciiPool.length > 0) {
      for (let i = 0; i < targetAsciiCount; i++) {
        requiredChars.push(asciiPool[rng(asciiPool.length)] as string);
      }
    }
  }

  if (requiredChars.length > actualLength) requiredChars = requiredChars.slice(0, actualLength);

  const positionsSet = new Set<number>();
  while (positionsSet.size < requiredChars.length) positionsSet.add(rng(actualLength));
  const positions = Array.from(positionsSet);
  for (let i = 0; i < requiredChars.length; i++) {
    buffer[positions[i] as number] = requiredChars[i] as string;
  }

  const { entropy, combinations } = computeEntropy(charsetLen, actualLength);
  return { password: buffer.join(""), entropy, combinations };
}
