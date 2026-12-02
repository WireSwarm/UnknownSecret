// Rôle : accès typé à l'oracle legacy/src/utils/passwordGen.js pour les tests de parité (aléa simulé par window.crypto).
// Contrainte : lit legacy/ (gelé, supprimé en fin de M2) ; jamais importé par du code de production.
// @ts-expect-error : l'oracle est du JavaScript sans types
import * as legacyRaw from "../../legacy/src/utils/passwordGen.js";

export interface LegacyApi {
  CHAR_SETS: Record<string, string>;
  getCharsetSizes(): Record<string, number>;
  buildCharset(p: { tokens?: string[]; excludeChars?: string; includeChars?: string }): string[];
  generatePassword(p: Record<string, unknown>): Promise<{
    password: string;
    entropy: number;
    combinations?: bigint;
  }>;
}

export const legacy = legacyRaw as unknown as LegacyApi;

/** Remplace `window.crypto.getRandomValues` par une suite uint32 donnée (l'oracle lit `window`). */
export function installOracleRandom(next: () => number): void {
  (globalThis as unknown as { window: unknown }).window = {
    crypto: {
      getRandomValues(array: Uint32Array) {
        array[0] = next();
        return array;
      },
    },
  };
}

export interface LegacyPoolConfig {
  tokens: string[];
  exclude: string;
  include: string;
  customCharset: string;
  standardCharsetDisabled: boolean;
  customWeight: number;
}

/** Transcription littérale de la construction du pool de `handleGenerate` (GeneratorPanel.jsx:384-425). */
export function legacyBuildPool(
  config: LegacyPoolConfig,
  options: { fixForbiddenOnStandardSet?: boolean } = {},
): string[] {
  let finalCharset: string[] = [];
  if (!config.standardCharsetDisabled) {
    // L'appel d'origine passe `exclude` et `include`, que buildCharset ne lit pas (il lit
    // `excludeChars` et `includeChars`) : le jeu standard n'est donc jamais filtré.
    // `fixForbiddenOnStandardSet` donne le jeu tel que C1 le décide (l'oracle avec le bon nom).
    finalCharset = options.fixForbiddenOnStandardSet
      ? legacy.buildCharset({ tokens: config.tokens, excludeChars: config.exclude })
      : (legacy.buildCharset({
          tokens: config.tokens,
          exclude: config.exclude,
          include: config.include,
        } as unknown as Parameters<LegacyApi["buildCharset"]>[0]) as string[]);
  }
  if (config.customCharset) {
    const excludeSet = new Set(config.exclude);
    const customPool = Array.from(config.customCharset).filter((c) => !excludeSet.has(c));
    if (customPool.length > 0) {
      if (config.standardCharsetDisabled) {
        finalCharset = customPool;
      } else {
        const S = finalCharset.length;
        const C = customPool.length;
        const P = Math.min(config.customWeight, 99) / 100;
        if (S > 0 && P > 0) {
          let k = (P * S) / (C * (1 - P));
          k = Math.max(1, Math.ceil(k));
          for (let i = 0; i < k; i++) finalCharset.push(...customPool);
        } else {
          finalCharset.push(...customPool);
        }
      }
    }
  }
  return finalCharset;
}
