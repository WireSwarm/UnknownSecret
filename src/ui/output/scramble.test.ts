import { describe, expect, it } from "vitest";

import { SCRAMBLE_ALPHABET, scrambleText } from "./scramble";

describe("scrambleText", () => {
  it("a la longueur demandée et n'utilise que l'alphabet", () => {
    for (const n of [0, 1, 12, 300]) {
      const text = scrambleText(n);
      expect(text).toHaveLength(n);
      for (const c of text) expect(SCRAMBLE_ALPHABET).toContain(c);
    }
  });
  it("suit la source aléatoire injectée", () => {
    expect(scrambleText(3, () => 0)).toBe("AAA");
    expect(scrambleText(2, () => 0.999999)).toBe("??");
  });
});
