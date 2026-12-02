import { describe, expect, it } from "vitest";
import { buildCharset } from "./charsets";
import { generatePassword } from "./generate";
import { installOracleRandom, legacy } from "./oracle.test-utils";
import { buildPool } from "./pool";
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

// ---------------------------------------------------------------------------
// C1 : écart voulu. Les caractères interdits ne sortent jamais, dans les deux modes.
// ---------------------------------------------------------------------------

const LOWER = "abcdefghijklmnopqrstuvwxyz";
const UPPER = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const DIGITS = "0123456789";
const COMMON = "!@#$%^&*?";
const SYMBOLS = "!\"#$%&'()*+,-./:;<=>?@[\\]^_`{|}~";

const run = (params: Params & { excludeChars?: string }, seed: number) =>
  generatePassword(params as never, moduloRandomInt(seededUint32(seed)));

const contains = (password: string, forbidden: string) => {
  const set = new Set(Array.from(forbidden));
  return Array.from(password).some((c) => set.has(c));
};

describe("C1 : les interdits n'apparaissent jamais", () => {
  it("repro : tout est interdit, rien n'est généré ni injecté", async () => {
    const r = await run(
      {
        length: 30,
        charset: Array.from("xyz"),
        ensureRobustness: true,
        excludeChars: LOWER + UPPER + DIGITS + SYMBOLS,
        activeGroups: { lower: true, upper: true, numbers: true, symbols: ["advanced"] },
      },
      1,
    );
    // Le jeu "xyz" est entièrement interdit (lettres) : rien à générer, aucune injection.
    expect(r.password).toBe("");
  });

  it("repro : une classe entièrement interdite n'injecte rien, les autres injectent", async () => {
    for (let seed = 0; seed < 50; seed++) {
      const r = await run(
        {
          length: 12,
          charset: Array.from("éèàù"),
          ensureRobustness: true,
          excludeChars: DIGITS,
          activeGroups: { lower: true, upper: true, numbers: true, symbols: false },
        },
        seed,
      );
      expect(contains(r.password, DIGITS)).toBe(false);
      expect(/[a-z]/.test(r.password)).toBe(true);
      expect(/[A-Z]/.test(r.password)).toBe(true);
    }
  });

  it("repro : ratio ASCII, tout l'ASCII interdit : rien d'injecté", async () => {
    const ascii = LOWER + UPPER + DIGITS + SYMBOLS;
    const r = await run(
      {
        length: 40,
        charset: Array.from("éèàù"),
        ensureMinAscii: true,
        minAsciiPercent: 100,
        excludeChars: ascii,
      },
      3,
    );
    expect(r.password).toHaveLength(40);
    expect(contains(r.password, ascii)).toBe(false);
  });

  it("repro : le ratio ASCII n'injecte que des caractères non interdits", async () => {
    for (let seed = 0; seed < 30; seed++) {
      const r = await run(
        {
          length: 60,
          charset: Array.from("éèàù"),
          ensureMinAscii: true,
          minAsciiPercent: 50,
          excludeChars: LOWER + SYMBOLS,
        },
        seed,
      );
      expect(contains(r.password, LOWER + SYMBOLS)).toBe(false);
      expect(
        Array.from(r.password).filter((c) => /[A-Z0-9]/.test(c)).length,
      ).toBeGreaterThanOrEqual(30);
    }
  });

  it("Q11 : un caractère à la fois obligatoire et interdit n'est pas injecté (l'interdit gagne)", async () => {
    for (const length of [6, 20]) {
      const r = await run(
        { length, charset: Array.from("abc"), mandatoryChars: "Zé", excludeChars: "Z" },
        length,
      );
      expect(r.password.includes("Z")).toBe(false);
      expect(r.password.includes("é")).toBe(true);
    }
    const bytes = await run(
      { charset: Array.from("abc"), targetByteSize: 16, mandatoryChars: "Zé", excludeChars: "Z" },
      4,
    );
    expect(bytes.password.includes("Z")).toBe(false);
    expect(bytes.password.includes("é")).toBe(true);
  });

  it("Q12 : les obligatoires sont injectés mais n'entrent pas dans le pool (comme l'oracle)", async () => {
    // Le pool ne contient que "a" : tout "Z" du résultat vient de l'injection, et il y en a un seul.
    const r = await run({ length: 20, charset: ["a"], mandatoryChars: "Z" }, 1);
    expect(r.password.split("Z").length - 1).toBe(1);
  });

  it("défense en profondeur : un jeu non filtré fourni par l'appelant est filtré", async () => {
    const r = await run({ length: 200, charset: Array.from("abcdef"), excludeChars: "abc" }, 1);
    expect(contains(r.password, "abc")).toBe(false);
    expect(r.password).toHaveLength(200);
    // Entropie sur le jeu filtré (3 éléments).
    expect(r.combinations).toBe(3n ** 200n);
  });

  it("jeu entièrement interdit : résultat vide, comme un jeu vide", async () => {
    const r = await run({ length: 10, charset: Array.from("ab"), excludeChars: "ab" }, 1);
    expect(r).toEqual({ password: "", entropy: 0 });
  });

  it("exclusions vides : sortie identique à l'oracle (garde-fou de l'étape 1)", async () => {
    await compare(
      {
        length: 40,
        charset: sets.ascii,
        ensureRobustness: true,
        ensureMinAscii: true,
        mandatoryChars: "é",
        excludeChars: "",
      },
      12,
    );
  });

  it("propriété : sur de nombreuses graines et configurations, aucun interdit en sortie", async () => {
    const tokenChoices = [["alphanums"], ["ascii"], ["ascii_extended"], ["emojis"], ["lowercase"]];
    const excludeChoices = [
      "",
      "aeiouAEIOU",
      LOWER,
      UPPER,
      DIGITS,
      COMMON,
      SYMBOLS,
      LOWER + UPPER + DIGITS,
      LOWER + UPPER + DIGITS + SYMBOLS,
      "\\<>",
      "é😀Ω",
      LOWER + DIGITS + COMMON,
    ];
    const customs = ["", "éèà", "😀🔥", "aZ9!"];
    const mandatories = ["", "Z", "é😀", "a1!"];
    const rand = seededUint32(2024);
    let runs = 0;
    for (let i = 0; i < 1200; i++) {
      const pick = <T>(xs: readonly T[]) => xs[rand() % xs.length] as T;
      const exclude = pick(excludeChoices);
      const pool = buildPool({
        tokens: pick(tokenChoices),
        exclude,
        customCharset: pick(customs),
        standardCharsetDisabled: rand() % 5 === 0,
        customWeight: pick([0, 10, 50]),
      });
      const byteMode = rand() % 2 === 0;
      const result = await run(
        {
          length: 1 + (rand() % 60),
          charset: pool,
          mandatoryChars: pick(mandatories),
          ensureRobustness: rand() % 2 === 0,
          ensureMinAscii: rand() % 2 === 0,
          minAsciiPercent: pick([5, 30, 100]),
          randomizeLength: rand() % 2 === 0,
          lengthDeviation: pick([5, 50]),
          targetByteSize: byteMode ? 1 + (rand() % 80) : null,
          activeGroups: {
            lower: rand() % 2 === 0,
            upper: rand() % 2 === 0,
            numbers: rand() % 2 === 0,
            symbols: pick([false, true, ["basic"], ["advanced"]]),
          },
          excludeChars: exclude,
        },
        i + 1,
      );
      expect(contains(result.password, exclude)).toBe(false);
      runs++;
    }
    expect(runs).toBe(1200);
  });
});
