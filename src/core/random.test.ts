import { describe, expect, it } from "vitest";
import { cryptoRandomInt, makeRandomInt } from "./random";
import { moduloRandomInt, seededUint32 } from "./random.test-utils";

/** Source scriptée : rend les valeurs données, puis échoue si on en demande davantage. */
function scripted(values: number[]) {
  let i = 0;
  const next = () => {
    if (i >= values.length) throw new Error("source épuisée");
    return values[i++] as number;
  };
  return { next, used: () => i };
}

/** Khi-deux de `n` tirages dans `max`, répartis en `bins` classes égales de l'intervalle. */
function chiSquare(rng: (max: number) => number, max: number, bins: number, n: number): number {
  const counts = new Array<number>(bins).fill(0);
  for (let i = 0; i < n; i++) {
    const bin = Math.floor((rng(max) / max) * bins);
    counts[bin] = (counts[bin] as number) + 1;
  }
  const expected = n / bins;
  return counts.reduce((acc, c) => acc + (c - expected) ** 2 / expected, 0);
}

describe("C3 : tirage par rejet", () => {
  it("rejette les valeurs au-dessus du plus grand multiple de max", () => {
    // max = 10 : plus grand multiple = 4294967290. 4294967291 et 4294967295 doivent être rejetées.
    const src = scripted([4294967291, 4294967295, 7]);
    expect(makeRandomInt(src.next)(10)).toBe(7);
    expect(src.used()).toBe(3);
    // L'ancien modulo aurait rendu 4294967291 % 10 = 1.
    expect(moduloRandomInt(scripted([4294967291]).next)(10)).toBe(1);
  });

  it("accepte la dernière valeur valide (limite - 1) et rejette la limite", () => {
    expect(makeRandomInt(scripted([4294967289]).next)(10)).toBe(9);
    const src = scripted([4294967290, 3]);
    expect(makeRandomInt(src.next)(10)).toBe(3);
    expect(src.used()).toBe(2);
  });

  it("une puissance de 2 ne rejette jamais, max = 1 consomme un tirage", () => {
    const src = scripted([4294967295]);
    expect(makeRandomInt(src.next)(256)).toBe(255);
    const one = scripted([123]);
    expect(makeRandomInt(one.next)(1)).toBe(0);
    expect(one.used()).toBe(1);
  });

  it("refuse un max invalide", () => {
    const r = makeRandomInt(seededUint32(1));
    for (const bad of [0, -1, 1.5, Number.NaN, 2 ** 32 + 1])
      expect(() => r(bad)).toThrow(RangeError);
  });

  it("uniforme (khi-deux, graine fixe) là où le modulo est biaisé", () => {
    // max = 3 000 000 000 : sous le modulo, [0, 1,29e9) a deux antécédents, le reste un seul.
    const max = 3_000_000_000;
    const bins = 10;
    const n = 100_000;
    const critical = 27.88; // khi-deux, 9 degrés de liberté, p = 0,001
    const rejection = chiSquare(makeRandomInt(seededUint32(42)), max, bins, n);
    const modulo = chiSquare(moduloRandomInt(seededUint32(42)), max, bins, n);
    expect(rejection).toBeLessThan(critical);
    expect(modulo).toBeGreaterThan(critical * 10); // le biais d'origine est bien détecté
  });

  it("uniforme sur un pool de 57 457 éléments (khi-deux sur 50 classes, graine fixe)", () => {
    const rejection = chiSquare(makeRandomInt(seededUint32(7)), 57457, 50, 200_000);
    expect(rejection).toBeLessThan(85.35); // 49 degrés de liberté, p = 0,001
  });

  it("cryptoRandomInt reste dans [0, max) avec la vraie source", () => {
    for (let i = 0; i < 2000; i++) {
      const v = cryptoRandomInt(57457);
      expect(Number.isInteger(v) && v >= 0 && v < 57457).toBe(true);
    }
  });
});
