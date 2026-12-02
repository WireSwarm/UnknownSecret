import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { legacyPath } from "./legacy-oracle";
import {
  BASE_ALPHABET,
  BASE_LENGTH,
  checkFields,
  generateBase,
  newCheckSample,
  pickSuffix,
  REPLACEMENT_CHAR,
  SPECIAL_SUFFIXES,
} from "./unicode-check";

/** Source déterministe : une suite fixe de tirages. */
function seq(values: number[]) {
  let i = 0;
  return (max: number) => {
    const v = (values[i % values.length] as number) % max;
    i++;
    return v;
  };
}

describe("alphabet et suffixes (UnicodeChecker.jsx:33-47)", () => {
  const src = readFileSync(legacyPath("components/generator/UnicodeChecker.jsx"), "utf8");
  it("même alphabet de base que l'oracle", () => {
    const m = src.match(/const charset = '([^']+)'/);
    expect(m?.[1]).toBe(BASE_ALPHABET);
  });
  it("mêmes 17 suffixes que l'oracle, dans le même ordre", () => {
    const block = src.slice(
      src.indexOf("const SPECIAL_SUFFIXES = ["),
      src.indexOf("];", src.indexOf("const SPECIAL_SUFFIXES")),
    );
    const oracle = [...block.matchAll(/'([^']+)'/g)].map((m) => m[1]);
    expect(oracle).toHaveLength(17);
    expect([...SPECIAL_SUFFIXES]).toEqual(oracle);
  });
  it("chaque suffixe est un seul point de code hors BMP (4 octets en UTF-8)", () => {
    for (const s of SPECIAL_SUFFIXES) {
      expect([...s]).toHaveLength(1);
      expect(new TextEncoder().encode(s)).toHaveLength(4);
    }
  });
});

describe("tirage injecté (correction C2)", () => {
  it("la base fait 10 caractères tirés de l'alphabet, un tirage par caractère", () => {
    const calls: number[] = [];
    const base = generateBase((max) => {
      calls.push(max);
      return calls.length - 1;
    });
    expect(base).toBe(BASE_ALPHABET.slice(0, BASE_LENGTH));
    expect(calls).toEqual(Array(10).fill(BASE_ALPHABET.length));
  });
  it("le suffixe vient des 17, tiré par la source injectée", () => {
    const calls: number[] = [];
    expect(
      pickSuffix((max) => {
        calls.push(max);
        return 16;
      }),
    ).toBe("𓁑");
    expect(calls).toEqual([17]);
    expect(pickSuffix(() => 0)).toBe("𒁦");
  });
  it("ordre des tirages : la base d'abord, puis le suffixe, comme l'oracle", () => {
    const calls: number[] = [];
    newCheckSample((max) => {
      calls.push(max);
      return 0;
    });
    expect(calls).toEqual([...Array(10).fill(BASE_ALPHABET.length), 17]);
  });
  it("tous les index d'une source couvrent bien tout l'alphabet et tous les suffixes", () => {
    const seen = new Set<string>();
    for (let i = 0; i < BASE_ALPHABET.length; i++) seen.add(generateBase(() => i)[0] as string);
    expect(seen.size).toBe(new Set(BASE_ALPHABET).size);
    expect(new Set(SPECIAL_SUFFIXES.map((_, i) => pickSuffix(() => i))).size).toBe(17);
  });
  it("résultat reproductible avec une source déterministe", () => {
    const a = newCheckSample(seq([3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5]));
    const b = newCheckSample(seq([3, 1, 4, 1, 5, 9, 2, 6, 5, 3, 5]));
    expect(a).toEqual(b);
    expect(a.base).toHaveLength(10);
  });
  it("le module n'utilise jamais Math.random", () => {
    expect(readFileSync(new URL("./unicode-check.ts", import.meta.url), "utf8")).not.toMatch(
      /Math\.random\(/,
    );
  });
});

describe("champs et statuts", () => {
  const sample = { base: "AbCdEfGhIj", suffix: "𒁦" };
  const [f1, f2, f3] = checkFields(sample);
  it("champ 1 : base + suffixe, valide", () => {
    expect(f1).toMatchObject({
      id: "unicode",
      index: 1,
      value: "AbCdEfGhIj𒁦",
      status: "valid",
      labelKey: "field1_label",
      statusKey: "field1_status",
    });
  });
  it("champ 2 : base + U+FFFD, refusé", () => {
    expect(f2).toMatchObject({
      id: "replacement",
      index: 2,
      value: `AbCdEfGhIj${REPLACEMENT_CHAR}`,
      status: "invalid",
      statusKey: "field2_status",
    });
    expect(REPLACEMENT_CHAR.codePointAt(0)).toBe(0xfffd);
  });
  it("champ 3 : base seule, refusé", () => {
    expect(f3).toMatchObject({
      id: "no-suffix",
      index: 3,
      value: "AbCdEfGhIj",
      status: "invalid",
      statusKey: "field3_status",
    });
  });
});
