import { describe, expect, it } from "vitest";
import {
  CRACK_SCENARIOS,
  effectiveSeconds,
  formatDuration,
  loadingTimes,
  SHORTCUT_SECONDS,
  scrambleLength,
  shortcutResult,
  shouldShortcut,
  ZXCVBN_DEBOUNCE_MS,
} from "./crack";
import { translate } from "./i18n";

// Références recopiées de l'oracle.
// PasswordStats.jsx:33-36.
function oracleShortcut(password: string): boolean {
  const uniqueChars = new Set(password).size;
  const estimatedEntropy = password.length * Math.log2(uniqueChars || 1);
  return estimatedEntropy > 130 || password.length >= 40;
}
// PasswordStats.jsx:576-591, avec `t` de l'oracle.
function oracleFormat(seconds: number, pq: boolean, lang: "fr" | "en"): string {
  const t = (k: string, n?: number) => translate(lang, k, n);
  let val = seconds;
  if (pq) val = Math.sqrt(seconds);
  if (val < 1) return t("time_instantly");
  if (val < 60) return t("time_seconds", Math.round(val));
  if (val < 3600) return t("time_minutes", Math.round(val / 60));
  if (val < 86400) return t("time_hours", Math.round(val / 3600));
  if (val < 31536000) return t("time_days", Math.round(val / 86400));
  if (val < 31536000 * 100) return t("time_years", Math.round(val / 31536000));
  if (val < 31536000 * 1000) return t("time_centuries");
  if (val < 31536000 * 1e6) return t("time_millennia");
  if (val < 31536000 * 1e9) return t("time_millions_years");
  if (val < 31536000 * 14e9) return t("time_billions_years");
  return t("time_universe_age");
}

const render = (seconds: number, pq: boolean, lang: "fr" | "en") => {
  const d = formatDuration(seconds, pq);
  return translate(lang, d.key, d.n);
};

describe("raccourci zxcvbn (PasswordStats.jsx:36-47)", () => {
  it("mêmes décisions que l'oracle", () => {
    const samples = [
      "",
      "a",
      "abc123",
      "a".repeat(39),
      "a".repeat(40),
      "a".repeat(100),
      "aB3$".repeat(9),
      "aB3$".repeat(10),
      "😀".repeat(20),
      "😀".repeat(19),
      "漢字かな一二三四五六七八九十".repeat(2),
      "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%^&*",
    ];
    for (const pw of samples) expect(shouldShortcut(pw)).toBe(oracleShortcut(pw));
  });
  it("40 unités UTF-16 déclenchent le raccourci : 20 emojis suffisent", () => {
    expect("😀".repeat(20).length).toBe(40);
    expect(shouldShortcut("😀".repeat(20))).toBe(true);
    expect(shouldShortcut("😀".repeat(19))).toBe(false);
  });
  it("39 caractères peu variés ne le déclenchent pas, 40 si", () => {
    expect(shouldShortcut("a".repeat(39))).toBe(false);
    expect(shouldShortcut("a".repeat(40))).toBe(true);
  });
  it("l'estimation au-delà de 130 bits le déclenche avant 40 caractères", () => {
    const pw = "abcdefghijklmnopqrstuvwxyzABCDEF"; // 32 distincts, 32 car. : 160 bits
    expect(pw.length).toBeLessThan(40);
    expect(shouldShortcut(pw)).toBe(true);
  });
  it("résultat fixe : 1e25 partout, aucun avertissement", () => {
    const r = shortcutResult();
    expect(SHORTCUT_SECONDS).toBe(1e25);
    expect(Object.values(r.crack_times_seconds)).toEqual([1e25, 1e25, 1e25, 1e25]);
    expect(r.score).toBe(4);
    expect(r.feedback).toEqual({ warning: "", suggestions: [] });
  });
  it("constantes de l'oracle", () => {
    expect(ZXCVBN_DEBOUNCE_MS).toBe(600);
    expect(Object.values(loadingTimes())).toEqual([0, 0, 0, 0]);
  });
});

describe("scénarios", () => {
  it("quatre scénarios dans l'ordre d'affichage, avec cadence et clés", () => {
    expect(CRACK_SCENARIOS.map((s) => [s.id, s.timesKey, s.rate])).toEqual([
      ["offline-fast", "offline_fast_hashing_1e10_per_second", "10B/sec"],
      ["offline-slow", "offline_slow_hashing_1e4_per_second", "10k/sec"],
      ["unthrottled", "online_no_throttling_10_per_second", "10/sec"],
      ["throttled", "online_throttling_100_per_hour", "100/hour"],
    ]);
    expect(CRACK_SCENARIOS.map((s) => s.labelKey)).toEqual([
      "crack_offline_fast_label",
      "crack_offline_slow_label",
      "crack_unthrottled_label",
      "crack_throttled_label",
    ]);
    for (const s of CRACK_SCENARIOS) {
      expect(translate("fr", s.labelKey)).not.toBe(s.labelKey);
      expect(translate("en", s.tooltipKey)).not.toBe(s.tooltipKey);
    }
  });
  it("post-quantique : racine carrée des secondes", () => {
    expect(effectiveSeconds(100, false)).toBe(100);
    expect(effectiveSeconds(100, true)).toBe(10);
    expect(effectiveSeconds(1e25, true)).toBeCloseTo(3162277660168.3794, -2);
  });
  it("scramble : 10 à 14 caractères", () => {
    expect(scrambleLength(() => 0)).toBe(10);
    expect(scrambleLength(() => 0.999999)).toBe(14);
  });
});

describe("durées (PasswordStats.jsx:576-591)", () => {
  const Y = 31536000;
  const values = [
    0,
    0.4,
    0.999,
    1,
    1.4,
    59,
    59.4,
    59.5,
    60,
    89,
    3599,
    3600,
    7200,
    86399,
    86400,
    3 * 86400,
    Y - 1,
    Y,
    50 * Y,
    Y * 100 - 1,
    Y * 100,
    Y * 999,
    Y * 1000,
    Y * 5e5,
    Y * 1e6,
    Y * 5e8,
    Y * 1e9,
    Y * 13e9,
    Y * 14e9,
    1e25,
    1e40,
    Number.POSITIVE_INFINITY,
    Number.NaN,
  ];
  it("même texte que l'oracle, FR et EN, avec et sans post-quantique", () => {
    for (const v of values)
      for (const pq of [false, true])
        for (const lang of ["fr", "en"] as const)
          expect(render(v, pq, lang)).toBe(oracleFormat(v, pq, lang));
  });
  it("rend une clé de traduction et un nombre", () => {
    expect(formatDuration(0.2, false)).toEqual({ key: "time_instantly" });
    expect(formatDuration(30, false)).toEqual({ key: "time_seconds", n: 30 });
    expect(formatDuration(120, false)).toEqual({ key: "time_minutes", n: 2 });
    expect(formatDuration(7200, false)).toEqual({ key: "time_hours", n: 2 });
    expect(formatDuration(3 * 86400, false)).toEqual({ key: "time_days", n: 3 });
    expect(formatDuration(5 * Y, false)).toEqual({ key: "time_years", n: 5 });
    expect(formatDuration(200 * Y, false)).toEqual({ key: "time_centuries" });
    expect(formatDuration(1e25, false)).toEqual({ key: "time_universe_age" });
  });
  it("le résultat fixe du raccourci donne « Âge de l'univers » ; en post-quantique, « Millénaires » (Q18)", () => {
    expect(render(1e25, false, "fr")).toBe("Âge de l'univers");
    expect(render(1e25, true, "en")).toBe("Millennia");
    expect(render(1e25, true, "fr")).toBe("Des millénaires");
  });
  it("surprise (Q17) : au pluriel d'origine, 1 seconde s'écrit « 1 secondes »", () => {
    expect(render(1, false, "fr")).toBe("1 secondes");
    expect(render(1, false, "en")).toBe("1 seconds");
  });
});
