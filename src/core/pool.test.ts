import { describe, expect, it } from "vitest";
import { oraclePoolProof, proof } from "./parite.test-utils";
import { buildPool, customCopies } from "./pool";

describe("parité du pool avec handleGenerate", () => {
  const tokenSets = [["alphanums"], ["ascii"], ["ascii_extended"], ["lowercase", "numbers"], []];
  const customs = ["", "é", "éèà😀", "αβγδεζηθικλμνξοπρστυφχψω", "aa"];
  const weights = [0, 1, 5, 10, 25, 50, 75, 99, 100, 250, -3];

  it("même pool sur une grille (jeux, personnalisés, poids, désactivation)", () => {
    let n = 0;
    for (const tokens of tokenSets) {
      for (const customCharset of customs) {
        for (const customWeight of weights) {
          for (const standardCharsetDisabled of [false, true]) {
            const exclude = "";
            const cfg = { tokens, exclude, customCharset, standardCharsetDisabled, customWeight };
            expect(proof(buildPool(cfg))).toEqual(oraclePoolProof({ ...cfg, include: "x" }));
            n++;
          }
        }
      }
    }
    expect(n).toBe(5 * 5 * 11 * 2);
  });

  it("même pool avec de grands jeux", () => {
    for (const customWeight of [0, 10, 99]) {
      const cfg = {
        tokens: ["active_languages"],
        exclude: "",
        customCharset: "😀🔥",
        standardCharsetDisabled: false,
        customWeight,
      };
      expect(proof(buildPool(cfg))).toEqual(oraclePoolProof({ ...cfg, include: "" }));
    }
  });
});

describe("exclusions : mêmes pools que l'oracle quand le jeu standard n'est pas concerné", () => {
  it("jeu standard désactivé, ou aucun caractère exclu dans le jeu standard", () => {
    for (const exclude of ["a", "aé", "😀🔥"]) {
      const disabled = {
        tokens: ["ascii"],
        exclude,
        customCharset: "éèa😀",
        standardCharsetDisabled: true,
        customWeight: 40,
      };
      expect(proof(buildPool(disabled))).toEqual(oraclePoolProof({ ...disabled, include: "" }));
    }
    const untouched = {
      tokens: ["alphanums"],
      exclude: "é😀",
      customCharset: "éèà😀",
      standardCharsetDisabled: false,
      customWeight: 40,
    };
    expect(proof(buildPool(untouched))).toEqual(oraclePoolProof({ ...untouched, include: "" }));
  });
});

describe("C1 : écart voulu, les interdits filtrent aussi le jeu standard", () => {
  it("égal à l'oracle avec le bon nom de paramètre (excludeChars) sur une grille", () => {
    for (const tokens of [["alphanums"], ["ascii"], ["ascii_extended"], ["lowercase", "numbers"]]) {
      for (const customCharset of ["", "éèà😀", "aa"]) {
        for (const customWeight of [0, 10, 99]) {
          for (const standardCharsetDisabled of [false, true]) {
            for (const exclude of ["a", "aé", "😀\\<>", "abcdefghijklmnopqrstuvwxyz"]) {
              const cfg = { tokens, exclude, customCharset, standardCharsetDisabled, customWeight };
              expect(proof(buildPool(cfg))).toEqual(
                oraclePoolProof({ ...cfg, include: "" }, { fixForbiddenOnStandardSet: true }),
              );
            }
          }
        }
      }
    }
  });

  it("un caractère interdit n'est jamais dans le pool, même en jeu standard", () => {
    const pool = buildPool({
      tokens: ["ascii"],
      exclude: "\\<>aZ",
      customCharset: "<é",
      standardCharsetDisabled: false,
      customWeight: 30,
    });
    for (const c of Array.from("\\<>aZ")) expect(pool).not.toContain(c);
    expect(pool).toContain("é");
  });
});

describe("pondération k = max(1, ceil(P*S / (C*(1-P))))", () => {
  it("même k que la formule d'origine sur une grille (P, S, C)", () => {
    for (const weight of [0, 1, 7, 33, 50, 80, 99, 100, 1000]) {
      for (const S of [0, 1, 26, 62, 95, 1000, 57457]) {
        for (const C of [1, 2, 5, 40, 500]) {
          const P = Math.min(weight, 99) / 100;
          let expected = 1;
          if (S > 0 && P > 0) expected = Math.max(1, Math.ceil((P * S) / (C * (1 - P))));
          expect(customCopies(S, C, weight)).toBe(expected);
        }
      }
    }
  });

  it("poids NaN ou négatif : un seul ajout", () => {
    expect(customCopies(100, 3, Number.NaN)).toBe(1);
    expect(customCopies(100, 3, -5)).toBe(1);
  });
});
