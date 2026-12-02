import { describe, expect, it } from "vitest";
import { buildCharset } from "./charsets";
import { generatePassword } from "./generate";
import { installOracleRandom, legacy } from "./oracle.test-utils";
import { moduloRandomInt, seededUint32 } from "./random.test-utils";

type Params = Record<string, unknown>;

/** Exécute l'oracle et le port avec la même suite d'aléa ; vérifie sortie ET consommation de l'aléa. */
async function compare(params: Params, seed: number) {
  const nextOracle = seededUint32(seed);
  installOracleRandom(nextOracle);
  const expected = await legacy.generatePassword(params);

  const nextMine = seededUint32(seed);
  const actual = await generatePassword(params, moduloRandomInt(nextMine));

  expect(actual.password).toBe(expected.password);
  expect(actual.entropy).toBe(expected.entropy);
  expect(actual.combinations).toBe(expected.combinations);
  // Même nombre de tirages consommés : la suite repart au même point.
  expect(nextMine()).toBe(nextOracle());
}

const sets = {
  alphanums: buildCharset({ tokens: ["alphanums"] }),
  ascii: buildCharset({ tokens: ["ascii"] }),
  ascii_extended: buildCharset({ tokens: ["ascii_extended"] }),
  symbols_set: buildCharset({ tokens: ["symbols_set"] }),
  emojis: buildCharset({ tokens: ["emojis"] }),
  all_unicode: buildCharset({ tokens: ["all_unicode"] }),
  custom: Array.from("éèà😀Ωあ"),
  fourByteOnly: Array.from("😀🔥"),
  lowerOnly: Array.from("abc"),
};

const GROUP_COMBOS = Array.from({ length: 16 }, (_, m) => ({
  lower: !!(m & 1),
  upper: !!(m & 2),
  numbers: !!(m & 4),
  symbolsBits: !!(m & 8),
}));
const SYMBOL_FORMS = [false, true, ["basic"], ["advanced"], []] as const;

describe("parité generatePassword, mode longueur", () => {
  it("longueurs et jeux", async () => {
    for (const [name, charset] of Object.entries(sets)) {
      for (const length of [0, 1, 2, 5, 16, 64, 200]) {
        await compare({ length, charset }, length * 31 + name.length);
      }
    }
  });

  it("longueur aléatoire, toutes déviations", async () => {
    for (const length of [1, 2, 10, 16, 100, 333]) {
      for (const lengthDeviation of [undefined, 0, -5, 1, 5, 50, 99, 100, 150]) {
        for (const seed of [1, 2, 3]) {
          await compare(
            { length, charset: sets.ascii, randomizeLength: true, lengthDeviation },
            seed * 1000 + length,
          );
        }
      }
    }
  });

  it("ratio ASCII", async () => {
    for (const length of [1, 10, 16, 99, 200]) {
      for (const minAsciiPercent of [undefined, 0, -1, 1, 5, 30, 100, 250]) {
        for (const ensureMinAscii of [true, false]) {
          await compare(
            { length, charset: sets.emojis, ensureMinAscii, minAsciiPercent },
            length + 7,
          );
        }
      }
    }
  });

  it("caractères obligatoires (dont emojis, plus longs que la longueur)", async () => {
    for (const mandatoryChars of ["", "Z", "Zé", "😀😀😀", "abcdefghijklmnopqrstuvwxyz", "é😀Ω"]) {
      for (const length of [1, 3, 16]) {
        await compare({ length, charset: sets.ascii_extended, mandatoryChars }, length + 11);
      }
    }
  });

  it("ensureRobustness avec chaque combinaison de groupes et de formes de symboles", async () => {
    let n = 0;
    for (const g of GROUP_COMBOS) {
      for (const form of SYMBOL_FORMS) {
        const activeGroups = {
          lower: g.lower,
          upper: g.upper,
          numbers: g.numbers,
          symbols: g.symbolsBits ? form : false,
        };
        for (const length of [2, 16]) {
          await compare(
            { length, charset: sets.emojis, ensureRobustness: true, activeGroups },
            n++ + 100,
          );
        }
      }
    }
    // activeGroups par défaut et partiel
    await compare({ length: 16, charset: sets.ascii, ensureRobustness: true }, 5);
    await compare(
      { length: 16, charset: sets.ascii, ensureRobustness: true, activeGroups: { lower: true } },
      6,
    );
  });

  it("tout combiné", async () => {
    for (const seed of [1, 2, 3, 4, 5, 6, 7, 8]) {
      await compare(
        {
          length: 40,
          charset: sets.all_unicode,
          mandatoryChars: "é😀",
          ensureRobustness: true,
          randomizeLength: true,
          lengthDeviation: 25,
          ensureMinAscii: true,
          minAsciiPercent: 20,
          activeGroups: { lower: true, upper: true, numbers: true, symbols: ["basic"] },
        },
        seed,
      );
    }
  });

  it("jeu vide, jeu en chaîne, longueur donnée en chaîne", async () => {
    await compare({ length: 10, charset: [] }, 1);
    await compare({ length: 10, charset: "abcé😀" }, 2);
    await compare({ length: "12" as unknown as number, charset: sets.alphanums }, 3);
    await compare({}, 4);
  });

  it("jeu pondéré (doublons) : l'entropie suit la taille du jeu avec doublons", async () => {
    const weighted = [...sets.alphanums, ...sets.custom, ...sets.custom, ...sets.custom];
    await compare({ length: 30, charset: weighted }, 9);
  });

  it("grande longueur : cède la main tous les 10 000 caractères, même résultat", async () => {
    await compare({ length: 25001, charset: sets.ascii_extended }, 77);
  });
});

describe("parité generatePassword, mode octets", () => {
  it("cible de 1 à 80 octets, plusieurs jeux", async () => {
    for (const name of [
      "alphanums",
      "ascii_extended",
      "emojis",
      "all_unicode",
      "custom",
    ] as const) {
      for (let targetByteSize = 1; targetByteSize <= 80; targetByteSize++) {
        await compare({ charset: sets[name], targetByteSize }, targetByteSize * 13 + name.length);
      }
    }
  });

  it("jeu de caractères de 4 octets seulement : s'arrête quand plus rien ne rentre", async () => {
    for (let targetByteSize = 1; targetByteSize <= 20; targetByteSize++) {
      await compare({ charset: sets.fourByteOnly, targetByteSize }, targetByteSize);
    }
  });

  it("obligatoires et robustesse en mode octets", async () => {
    for (const mandatoryChars of ["", "é", "😀😀😀😀😀", "Z😀é"]) {
      for (const targetByteSize of [1, 4, 5, 16, 72]) {
        for (const g of GROUP_COMBOS) {
          const activeGroups = {
            lower: g.lower,
            upper: g.upper,
            numbers: g.numbers,
            symbols: g.symbolsBits ? ["advanced"] : false,
          };
          await compare(
            {
              charset: sets.all_unicode,
              targetByteSize,
              mandatoryChars,
              ensureRobustness: true,
              activeGroups,
              length: 5,
              ensureMinAscii: true,
            },
            targetByteSize + Number(g.symbolsBits) * 3 + mandatoryChars.length,
          );
        }
      }
    }
  });

  it("cible nulle ou négative : retombe sur le mode longueur", async () => {
    await compare({ length: 8, charset: sets.ascii, targetByteSize: 0 }, 1);
    await compare({ length: 8, charset: sets.ascii, targetByteSize: -4 }, 2);
    await compare({ length: 8, charset: sets.ascii, targetByteSize: null }, 3);
  });

  it("grande cible : entropie au-delà de 50 000 caractères", async () => {
    await compare({ charset: sets.lowerOnly, targetByteSize: 50000 }, 5);
  });
});

describe("parité entropie et combinaisons au seuil 50 000", () => {
  it("juste avant, au seuil et après", async () => {
    for (const length of [49999, 50000, 50001]) {
      await compare({ length, charset: sets.lowerOnly }, length);
    }
    await compare({ length: 49999, charset: ["a"] }, 1);
    await compare({ length: 50000, charset: ["a"] }, 2);
  });
});
