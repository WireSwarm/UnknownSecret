// Rôle : entropie et combinaisons d'un mot de passe, paliers de force, géométrie de la barre, notation scientifique.
// Contrainte : repris tel quel de passwordGen.js et EntropyMeter.jsx ; couleurs et libellés restent à l'interface.

/** En dessous de ce nombre de caractères, les combinaisons sont calculées exactement en BigInt. */
export const BIGINT_LENGTH_LIMIT = 50000;

export interface EntropyResult {
  entropy: number;
  /** Absent à partir de 50 000 caractères (comme l'oracle). */
  combinations?: bigint;
}

/**
 * Entropie d'un mot de passe de `length` caractères tirés dans un jeu de `charsetSize` éléments.
 * Sous 50 000 : taille en bits de N^L (BigInt, donc floor(L*log2 N) + 1) ; au-delà : round(L*log2 N).
 */
export function computeEntropy(charsetSize: number, length: number): EntropyResult {
  if (length < BIGINT_LENGTH_LIMIT) {
    const combinations = BigInt(charsetSize) ** BigInt(length);
    return { entropy: combinations.toString(2).length, combinations };
  }
  return { entropy: Math.round(length * Math.log2(charsetSize || 1)) };
}

export type StrengthTierId =
  | "very_weak"
  | "weak"
  | "medium"
  | "strong"
  | "excellent"
  | "overkill"
  | "paranoiac"
  | "absolute_demon";

/** Les 8 paliers, du plus faible au plus fort ; `minBits` s'applique à l'entropie effective (inclus). */
export const STRENGTH_TIERS: readonly { id: StrengthTierId; minBits: number }[] = [
  { id: "very_weak", minBits: 0 },
  { id: "weak", minBits: 20 },
  { id: "medium", minBits: 40 },
  { id: "strong", minBits: 60 },
  { id: "excellent", minBits: 100 },
  { id: "overkill", minBits: 500 },
  { id: "paranoiac", minBits: 2000 },
  { id: "absolute_demon", minBits: 15000 },
];

/** Largeur du libellé à gauche de la barre, en pixels (le remplissage part de là). */
export const BAR_LABEL_OFFSET_PX = 136;

export type Halo = "none" | "glow" | "demon";

export interface Strength {
  tier: StrengthTierId;
  /** Entropie effective : la moitié en post-quantique (Grover). */
  effectiveBits: number;
  /** Valeur affichée (`Math.round(effectiveBits)`). */
  displayBits: number;
  /** Largeur du remplissage : `calc(<percent>% - <offsetPx>px)`. */
  bar: { percent: number; offsetPx: number };
  /** `glow` : halo de la barre si l'entropie effective dépasse 100 (strictement) ; `demon` : palier le plus haut. */
  halo: Halo;
  /** Le fond de la barre est atténué (opacité 0.3) quand l'entropie effective dépasse 100. */
  trackDimmed: boolean;
}

const full = (fraction: number) => ({
  percent: fraction * 50,
  offsetPx: fraction * BAR_LABEL_OFFSET_PX,
});

/** Palier de force et géométrie de la barre pour une entropie en bits (moitié si post-quantique). */
export function strengthTier(bits: number | undefined | null, postQuantum: boolean): Strength {
  const raw = bits || 0;
  const e = postQuantum ? raw / 2 : raw;
  const base = {
    effectiveBits: e,
    displayBits: Math.round(e),
    trackDimmed: e > 100,
  };
  const glow: Halo = e > 100 ? "glow" : "none";

  if (e >= 15000) {
    return {
      ...base,
      tier: "absolute_demon",
      bar: { percent: 100, offsetPx: BAR_LABEL_OFFSET_PX },
      halo: "demon",
    };
  }
  if (e >= 2000) {
    return {
      ...base,
      tier: "paranoiac",
      bar: { percent: 100, offsetPx: BAR_LABEL_OFFSET_PX },
      halo: glow,
    };
  }
  if (e >= 500) {
    return {
      ...base,
      tier: "overkill",
      bar: { percent: 75, offsetPx: BAR_LABEL_OFFSET_PX },
      halo: glow,
    };
  }
  if (e >= 100) {
    // 100 à 125 bits : 80 % à 100 % de la piste (sature à 125).
    const progress = Math.min(1, (e - 100) / 25);
    return { ...base, tier: "excellent", bar: full(0.8 + progress * 0.2), halo: glow };
  }
  if (e >= 60) {
    const progress = Math.min(1, (e - 60) / 40);
    return { ...base, tier: "strong", bar: full(0.6 + progress * 0.2), halo: glow };
  }
  if (e >= 40) {
    return { ...base, tier: "medium", bar: full(0.4 + ((e - 40) / 20) * 0.2), halo: glow };
  }
  if (e >= 20) {
    return { ...base, tier: "weak", bar: full(0.2 + ((e - 20) / 20) * 0.2), halo: glow };
  }
  // Très faible : 5 % minimum pour rester visible.
  return { ...base, tier: "very_weak", bar: full(0.05 + (e / 20) * 0.15), halo: glow };
}

/** Largeur CSS du remplissage, au caractère près comme l'oracle. */
export function barWidthCss(bar: { percent: number; offsetPx: number }): string {
  return `calc(${bar.percent}% - ${bar.offsetPx}px)`;
}

const scientific = new Intl.NumberFormat("en-US", {
  notation: "scientific",
  maximumSignificantDigits: 3,
});

/** Combinaisons en notation scientifique (3 chiffres significatifs, `en-US`) ; vide si absentes. */
export function formatCombinations(combinations: bigint | undefined): string {
  return combinations ? scientific.format(combinations) : "";
}
