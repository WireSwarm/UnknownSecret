// Rôle : tests de copyWith : réussite, repli, double échec.
import { describe, expect, it } from "vitest";

import { copyWith } from "./copy";

describe("copyWith", () => {
  it("utilise le presse-papiers moderne quand il existe", async () => {
    const got: string[] = [];
    const ok = await copyWith(
      {
        writeText: async (t) => {
          got.push(t);
        },
        legacyCopy: () => false,
      },
      "un-secret",
    );
    expect(ok).toBe(true);
    expect(got).toEqual(["un-secret"]);
  });

  it("retombe sur le repli sans clipboard (contexte non sécurisé)", async () => {
    expect(await copyWith({ legacyCopy: () => true }, "x")).toBe(true);
  });

  it("retombe sur le repli quand l'écriture est refusée", async () => {
    const ok = await copyWith(
      {
        writeText: async () => {
          throw new Error("denied");
        },
        legacyCopy: () => true,
      },
      "x",
    );
    expect(ok).toBe(true);
  });

  it("renvoie faux quand tout échoue, sans lever", async () => {
    const ko = await copyWith(
      {
        writeText: async () => {
          throw new Error("denied");
        },
        legacyCopy: () => {
          throw new Error("no exec");
        },
      },
      "x",
    );
    expect(ko).toBe(false);
    expect(await copyWith({ legacyCopy: () => false }, "x")).toBe(false);
  });
});
