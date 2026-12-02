import { describe, expect, it } from "vitest";
import { buildCharset, CHAR_SETS, getCharsetSizes, HIERARCHY, isInDenyList } from "./charsets";
import { legacy } from "./oracle.test-utils";

const TOGGLES = ["lowercase", "uppercase", "numbers", "basic_symbols", "advanced_symbols"];

describe("parité buildCharset avec l'oracle", () => {
  it("CHAR_SETS identique", () => {
    expect({ ...CHAR_SETS }).toEqual(legacy.CHAR_SETS);
  });

  for (const level of HIERARCHY) {
    it(`jeu ${level} identique élément par élément`, () => {
      expect(buildCharset({ tokens: [level] })).toEqual(legacy.buildCharset({ tokens: [level] }));
    });
  }

  it("tailles des jeux identiques", () => {
    const sizes = getCharsetSizes();
    expect(sizes).toEqual(legacy.getCharsetSizes());
    console.info("tailles des jeux :", JSON.stringify(sizes));
  });

  it("toutes les combinaisons de cases (32) avec chaque jeu et sans jeu", () => {
    const levels = [undefined, ...HIERARCHY];
    let n = 0;
    for (let mask = 0; mask < 1 << TOGGLES.length; mask++) {
      const toggles = TOGGLES.filter((_, i) => mask & (1 << i));
      for (const level of levels) {
        const tokens = level ? [...toggles, level] : toggles;
        expect(buildCharset({ tokens })).toEqual(legacy.buildCharset({ tokens }));
        n++;
      }
    }
    expect(n).toBe(32 * 8);
  });

  it("jetons multiples, inconnus, ordre inversé", () => {
    const cases = [
      ["emojis", "ascii", "numbers"],
      ["all_unicode", "alphanums", "lowercase"],
      ["inconnu", "uppercase"],
      ["ascii_extended", "advanced_symbols", "basic_symbols"],
      [],
    ];
    for (const tokens of cases) {
      expect(buildCharset({ tokens })).toEqual(legacy.buildCharset({ tokens }));
    }
  });

  it("exclusions et ajouts, y compris les emojis (paires de substitution)", () => {
    const cases = [
      { tokens: ["ascii"], excludeChars: "aeiou\\<>" },
      { tokens: ["emojis"], excludeChars: "😀🔥a" },
      { tokens: ["all_unicode"], excludeChars: "é€Ω😀" },
      { tokens: ["alphanums"], includeChars: "é😀a" },
      { tokens: ["alphanums"], includeChars: "é😀", excludeChars: "é0" },
      { tokens: ["lowercase", "numbers"], excludeChars: "abc123" },
    ];
    for (const c of cases) expect(buildCharset(c)).toEqual(legacy.buildCharset(c));
  });

  it("résultats sans doublon, un élément par point de code", () => {
    const set = buildCharset({ tokens: ["all_unicode"] });
    expect(new Set(set).size).toBe(set.length);
    expect(set.every((c) => Array.from(c).length === 1)).toBe(true);
  });
});

describe("liste d'interdits", () => {
  it("recherche binaire identique à un balayage linéaire", async () => {
    const data = (await import("./data/unicode_denylist.json")).default.denylist;
    const linear = (cp: number) => data.some((r) => cp >= r.start && cp <= r.end);
    for (let cp = 0; cp <= 0x1ffff; cp += 1) expect(isInDenyList(cp)).toBe(linear(cp));
  });
});
