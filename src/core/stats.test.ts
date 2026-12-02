import { describe, expect, it } from "vitest";
import {
  bcryptState,
  buildStatCards,
  codePointLength,
  compatibilityState,
  countCharacters,
  STAT_CARD_IDS,
  utf8Size,
} from "./stats";

// Référence recopiée de l'oracle : useMemo des statistiques, PasswordStats.jsx:64-85.
function oracleStats(password: string, enableEmojiStats: boolean) {
  if (!password) return { lower: 0, upper: 0, number: 0, emoji: 0, symbol: 0, bytes: 0 };
  const chars = Array.from(password);
  const total = chars.length;
  const lowerRegex = /^[a-z]$/;
  const upperRegex = /^[A-Z]$/;
  const numberRegex = /^[0-9]$/;
  const emojiRegex = /\p{Extended_Pictographic}|\p{Emoji_Presentation}/u;
  let lower = 0;
  let upper = 0;
  let number = 0;
  let emoji = 0;
  chars.forEach((char) => {
    if (lowerRegex.test(char)) lower++;
    else if (upperRegex.test(char)) upper++;
    else if (numberRegex.test(char)) number++;
    else if (enableEmojiStats && emojiRegex.test(char)) emoji++;
  });
  const symbol = total - (lower + upper + number + emoji);
  const bytes = new TextEncoder().encode(password).length;
  return { lower, upper, number, emoji, symbol, bytes };
}

const SAMPLES = [
  "",
  "abcXYZ019",
  "é α ñ",
  "a😀b🎉",
  "!@#$ %^&*",
  "𒁦𓁑",
  "é",
  "漢字かな",
  "🇫🇷",
  "x".repeat(80),
];

describe("comptes par classe (PasswordStats.jsx:64-85)", () => {
  it("identique à l'oracle, emojis activés ou non", () => {
    for (const pw of SAMPLES)
      for (const emoji of [true, false])
        expect(countCharacters(pw, emoji)).toEqual(oracleStats(pw, emoji));
  });
  it("Symboles = tout le reste, é et α compris", () => {
    expect(countCharacters("éα", false)).toMatchObject({ symbol: 2, lower: 0 });
  });
  it("les emojis ne comptent que si le jeu actif l'autorise, sinon ils tombent dans Symboles", () => {
    expect(countCharacters("a😀", true)).toMatchObject({ emoji: 1, symbol: 0, lower: 1 });
    expect(countCharacters("a😀", false)).toMatchObject({ emoji: 0, symbol: 1, lower: 1 });
  });
  it("mot de passe vide : tout à zéro", () => {
    expect(countCharacters("", true)).toEqual({
      lower: 0,
      upper: 0,
      number: 0,
      emoji: 0,
      symbol: 0,
      bytes: 0,
    });
  });
  it("taille UTF-8 et longueur en points de code", () => {
    expect(utf8Size("aé😀")).toBe(1 + 2 + 4);
    expect(utf8Size("")).toBe(0);
    expect(codePointLength("a😀")).toBe(2);
    expect("a😀".length).toBe(3);
  });
});

describe("état Bcrypt (seuil 72 octets)", () => {
  it("vert jusqu'à 72 octets inclus, jaune au-delà, neutre sans mot de passe", () => {
    expect(bcryptState("a".repeat(72))).toMatchObject({
      status: "active",
      exceeded: false,
      bytes: 72,
    });
    expect(bcryptState("a".repeat(73))).toMatchObject({
      status: "caution",
      exceeded: true,
      bytes: 73,
    });
    expect(bcryptState("")).toMatchObject({ status: "neutral", exceeded: false, bytes: 0 });
  });
  it("compte les octets et non les caractères", () => {
    expect(bcryptState("😀".repeat(18)).status).toBe("active");
    expect(bcryptState("😀".repeat(19)).status).toBe("caution");
  });
});

describe("état Compatibilité", () => {
  it("vert sans risque, jaune avec risque, neutre sans mot de passe", () => {
    expect(compatibilityState("abc", false)).toBe("active");
    expect(compatibilityState("abc", true)).toBe("caution");
    expect(compatibilityState("", true)).toBe("neutral");
    expect(compatibilityState("", false)).toBe("neutral");
  });
});

describe("cartes (identifiants stables)", () => {
  it("sept cartes dans l'ordre, identifiants indépendants de la langue", () => {
    const cards = buildStatCards("aB3😀é", { enableEmojiStats: true, hasUnicodeCompat: false });
    expect(cards.map((c) => c.id)).toEqual([...STAT_CARD_IDS]);
    expect(cards.map((c) => c.labelKey)).toEqual([
      "stat_lowercase",
      "stat_uppercase",
      "stat_numbers",
      "stat_emojis",
      "stat_symbols",
      "stat_bcrypt",
      "stat_compatibility",
    ]);
    expect(cards.slice(0, 5).map((c) => c.count)).toEqual([1, 1, 1, 1, 1]);
    expect(
      cards.slice(0, 5).every((c) => c.showCount && !c.interactive && c.status === "active"),
    ).toBe(true);
    expect(cards.slice(5).every((c) => !c.showCount && c.interactive)).toBe(true);
  });
  it("une classe absente est neutre", () => {
    const cards = buildStatCards("abc", { enableEmojiStats: false, hasUnicodeCompat: false });
    expect(cards.find((c) => c.id === "emojis")?.status).toBe("neutral");
    expect(cards.find((c) => c.id === "lowercase")?.status).toBe("active");
  });
  it("Bcrypt jaune et Compatibilité jaune", () => {
    const cards = buildStatCards("😀".repeat(30), {
      enableEmojiStats: true,
      hasUnicodeCompat: true,
    });
    expect(cards.find((c) => c.id === "bcrypt")).toMatchObject({ status: "caution", count: 0 });
    expect(cards.find((c) => c.id === "compatibility")).toMatchObject({
      status: "caution",
      count: 0,
    });
  });
  it("sans mot de passe : tout est neutre", () => {
    const cards = buildStatCards("", { enableEmojiStats: true, hasUnicodeCompat: true });
    expect(cards.every((c) => c.status === "neutral" && c.count === 0)).toBe(true);
  });
});
