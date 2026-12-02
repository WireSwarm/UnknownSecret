// Rôle : vérifie que le stockage du navigateur ne lève jamais (absent, refusé, quota) et se comporte en mémoire quand il fonctionne.
import { afterEach, describe, expect, it, vi } from "vitest";

import { browserStore, memoryStore } from "./persistence";

afterEach(() => vi.unstubAllGlobals());

describe("browserStore", () => {
  it("sans window : lecture vide, écriture ignorée", () => {
    const s = browserStore("local");
    expect(s.get("k")).toBeNull();
    expect(() => s.set("k", "v")).not.toThrow();
  });
  it("un navigateur qui refuse l'accès ou l'écriture ne fait pas lever", () => {
    vi.stubGlobal("window", {
      get localStorage(): Storage {
        throw new Error("SecurityError");
      },
      sessionStorage: {
        getItem: () => {
          throw new Error("refusé");
        },
        setItem: () => {
          throw new Error("quota");
        },
      },
    });
    expect(browserStore("local").get("k")).toBeNull();
    expect(() => browserStore("local").set("k", "v")).not.toThrow();
    expect(browserStore("session").get("k")).toBeNull();
    expect(() => browserStore("session").set("k", "v")).not.toThrow();
  });
  it("un stockage qui marche relit ce qui a été écrit", () => {
    const map = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (k: string) => map.get(k) ?? null,
        setItem: (k: string, v: string) => void map.set(k, v),
      },
    });
    browserStore("local").set("a", "1");
    expect(browserStore("local").get("a")).toBe("1");
  });
});

describe("memoryStore", () => {
  it("lit et écrit", () => {
    const m = memoryStore({ a: "1" });
    m.set("b", "2");
    expect([m.get("a"), m.get("b"), m.get("c")]).toEqual(["1", "2", null]);
  });
});
