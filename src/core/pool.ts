// Rôle : assemble le jeu final de tirage (jeu standard, jeu personnalisé, pondération) comme handleGenerate.
// Contrainte : l'ordre et la répétition des éléments fixent l'indexation de l'aléa ; les interdits filtrent tout (C1).
import { buildCharset } from "./charsets";

/** Sous-ensemble minimal de la configuration dont le pool a besoin. */
export interface PoolParams {
  tokens: readonly string[];
  /** Caractères interdits (chaîne de points de code). */
  exclude: string;
  customCharset: string;
  standardCharsetDisabled: boolean;
  /** Part voulue du jeu personnalisé, en pourcents. */
  customWeight: number;
}

/**
 * Nombre de copies du jeu personnalisé pour qu'il pèse P dans le tirage :
 * k = max(1, ceil(P*S / (C*(1-P)))), P = min(poids, 99) / 100 ; sinon un seul ajout.
 */
export function customCopies(standardSize: number, customSize: number, weight: number): number {
  const P = Math.min(weight, 99) / 100;
  if (standardSize > 0 && P > 0) {
    const k = (P * standardSize) / (customSize * (1 - P));
    return Math.max(1, Math.ceil(k));
  }
  return 1;
}

export function buildPool(params: PoolParams): string[] {
  let finalCharset: string[] = [];
  if (!params.standardCharsetDisabled) {
    finalCharset = buildCharset({ tokens: params.tokens, excludeChars: params.exclude });
  }
  if (params.customCharset) {
    const excludeSet = new Set(params.exclude);
    const customPool = Array.from(params.customCharset).filter((c) => !excludeSet.has(c));
    if (customPool.length > 0) {
      if (params.standardCharsetDisabled) {
        finalCharset = customPool;
      } else {
        const k = customCopies(finalCharset.length, customPool.length, params.customWeight);
        for (let i = 0; i < k; i++) {
          for (const c of customPool) finalCharset.push(c);
        }
      }
    }
  }
  return finalCharset;
}
