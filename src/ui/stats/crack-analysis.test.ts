// Rôle : vérifie le choix entre raccourci et zxcvbn de la section « Analyse de sécurité ».
import { describe, expect, it, vi } from "vitest";

import { SHORTCUT_SECONDS } from "@/core";
import { analyzeCrack } from "./crack-analysis";

const real = {
  score: 2,
  crack_times_seconds: {
    online_throttling_100_per_hour: 1,
    online_no_throttling_10_per_second: 2,
    offline_fast_hashing_1e10_per_second: 3,
    offline_slow_hashing_1e4_per_second: 4,
  },
  feedback: { warning: "This is a very common password.", suggestions: [] },
};

describe("analyzeCrack", () => {
  it("un mot de passe vide n'est pas analysé", async () => {
    const analyze = vi.fn();
    expect(await analyzeCrack("", analyze)).toBeNull();
    expect(analyze).not.toHaveBeenCalled();
  });

  it("un mot de passe court passe par zxcvbn", async () => {
    const analyze = vi.fn().mockResolvedValue(real);
    expect(await analyzeCrack("password", analyze)).toBe(real);
    expect(analyze).toHaveBeenCalledWith("password");
  });

  it("40 caractères ou plus : résultat fixe, zxcvbn n'est pas lancé", async () => {
    const analyze = vi.fn();
    const r = await analyzeCrack("a".repeat(40), analyze);
    expect(analyze).not.toHaveBeenCalled();
    expect(r?.crack_times_seconds.offline_fast_hashing_1e10_per_second).toBe(SHORTCUT_SECONDS);
    expect(r?.feedback.warning).toBe("");
  });

  it("39 caractères distincts : l'estimation dépasse 130 bits, donc raccourci", async () => {
    const analyze = vi.fn();
    await analyzeCrack(
      Array.from({ length: 39 }, (_, i) => String.fromCharCode(0x100 + i)).join(""),
      analyze,
    );
    expect(analyze).not.toHaveBeenCalled();
  });
});
