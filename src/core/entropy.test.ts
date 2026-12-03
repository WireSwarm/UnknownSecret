import { describe, expect, it } from "vitest";
import {
  BIGINT_LENGTH_LIMIT,
  barWidthCss,
  computeEntropy,
  formatCombinations,
  STRENGTH_TIERS,
  strengthTier,
} from "./entropy";

import { readFixture } from "./parite.test-utils";

interface Rendered {
  tier: string;
  width: string;
  halo: "none" | "glow" | "demon";
  helix: boolean;
  trackDimmed: boolean;
  bitsText: string;
}

/** Sorties figées du composant d'origine `EntropyMeter` (rendu côté serveur, v1.0.2) pour chaque (bits, post-quantique). */
const frozen = readFixture<{
  meter: Record<string, [string, string, Rendered["halo"], boolean, boolean, string]>;
  combinations: Record<string, string | null>;
  absent: { width0: string; combText: string | null };
}>("entropy");

function oracle(entropy: number, postQuantum: boolean): Rendered {
  const row = frozen.meter[`${postQuantum}|${entropy}`];
  if (!row)
    throw new Error(`sortie non figée pour ${entropy} bits (post-quantique : ${postQuantum})`);
  const [tier, width, halo, helix, trackDimmed, bitsText] = row;
  return { tier, width, halo, helix, trackDimmed, bitsText };
}

/** Texte des combinaisons rendu par l'interface d'origine pour une valeur donnée. */
function oracleCombText(c: bigint): string | null {
  const text = frozen.combinations[c.toString()];
  if (text === undefined) throw new Error(`combinaisons non figées pour ${c}`);
  return text;
}

function mine(entropy: number, postQuantum: boolean) {
  const s = strengthTier(entropy, postQuantum);
  return {
    tier: s.tier,
    width: barWidthCss(s.bar),
    halo: s.halo,
    helix: s.halo === "demon",
    trackDimmed: s.trackDimmed,
  };
}

describe("parité des paliers et de la géométrie avec EntropyMeter", () => {
  const values = new Set<number>();
  for (let b = 0; b <= 3000; b++) values.add(b);
  for (let b = 3000; b <= 40000; b += 37) values.add(b);
  for (const t of STRENGTH_TIERS) {
    for (const k of [1, 2, 0.001, 0.5]) {
      values.add(t.minBits - 0.001 * k);
      values.add(t.minBits * 2 - 0.001 * k);
      values.add(t.minBits * 2 + 0.001 * k);
    }
    values.add(t.minBits);
    values.add(t.minBits * 2);
  }
  for (const b of [100, 100.5, 125, 125.01, 124.99, 14999.9, 15000, 29999.9, 30000]) values.add(b);
  const grid = [...values].filter((v) => v >= 0);

  for (const pq of [false, true]) {
    it(`même palier, largeur, halo et atténuation (post-quantique : ${pq})`, () => {
      for (const bits of grid) {
        const o = oracle(bits, pq);
        const m = mine(bits, pq);
        expect({ bits, ...pickGeometry(m) }).toEqual({ bits, ...pickGeometry(o) });
      }
    });

    it(`même valeur affichée (post-quantique : ${pq})`, () => {
      for (const bits of grid) {
        const o = oracle(bits, pq);
        expect(`${strengthTier(bits, pq).displayBits} bits`).toBe(o.bitsText.trim().split(" (")[0]);
      }
    });
  }

  it("entropie absente ou nulle : très faible, comme `entropy || 0`", () => {
    expect(strengthTier(undefined, false).tier).toBe("very_weak");
    expect(strengthTier(0, false)).toEqual(strengthTier(null, false));
    expect(barWidthCss(strengthTier(0, false).bar)).toBe(frozen.absent.width0);
  });

  it("8 paliers, seuils croissants", () => {
    expect(STRENGTH_TIERS.map((t) => t.minBits)).toEqual([0, 20, 40, 60, 100, 500, 2000, 15000]);
    expect(STRENGTH_TIERS).toHaveLength(8);
  });
});

function pickGeometry(r: { tier: string; width: string; halo: string; trackDimmed: boolean }) {
  return { tier: r.tier, width: r.width, halo: r.halo, trackDimmed: r.trackDimmed };
}

describe("parité de la notation scientifique", () => {
  const values = [
    1n,
    9n,
    999n,
    1000n,
    9995n,
    12345n,
    2n ** 64n,
    62n ** 16n,
    95n ** 20n,
    10n ** 30n,
    57457n ** 64n,
    3n ** 5000n,
  ];
  it("même texte que l'interface d'origine", () => {
    for (const c of values) {
      expect(formatCombinations(c)).toBe(oracleCombText(c));
    }
  });
  it("combinaisons absentes : ligne masquée dans l'original, texte vide ici", () => {
    expect(frozen.absent.combText).toBeNull();
    expect(formatCombinations(undefined)).toBe("");
  });
});

describe("entropie et combinaisons", () => {
  it("sous 50 000 : bitlength de N^L ; au-delà : round(L*log2 N) sans combinaisons", () => {
    expect(BIGINT_LENGTH_LIMIT).toBe(50000);
    const a = computeEntropy(62, 16);
    expect(a.combinations).toBe(62n ** 16n);
    expect(a.entropy).toBe((62n ** 16n).toString(2).length);
    const b = computeEntropy(2, 49999);
    expect(b.entropy).toBe(50000); // bitlength(2^49999) : un bit de plus que L*log2 N
    expect(b.combinations).toBeDefined();
    const c = computeEntropy(2, 50000);
    expect(c.entropy).toBe(50000);
    expect(c.combinations).toBeUndefined();
    expect(computeEntropy(1, 60000).entropy).toBe(0);
    expect(computeEntropy(1, 10)).toEqual({ entropy: 1, combinations: 1n });
  });
});
