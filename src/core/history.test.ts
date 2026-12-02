import { describe, expect, it } from "vitest";
import {
  addCopiedPassword,
  areAllVisible,
  clearKeepingFavorites,
  deleteEntry,
  type HistoryEntry,
  makeHistoryId,
  readHistory,
  renameEntry,
  serializeHistory,
  shouldWarnBeforeUnload,
  sortHistory,
  toggleAllVisible,
  toggleFavorite,
  toggleVisible,
} from "./history";

const e = (id: string, timestamp: number, favorite = false, name = ""): HistoryEntry => ({
  id,
  password: `pw-${id}`,
  entropy: 100,
  timestamp,
  favorite,
  name,
});

describe("ajout à la copie (App.jsx:18-31)", () => {
  it("la première copie ajoute une entrée non favorite, sans nom, en fin de liste", () => {
    const out = addCopiedPassword(
      [e("a", 1)],
      { password: "x", entropy: 42, timestamp: 500, alreadyCopied: false },
      "id9",
      999,
    );
    expect(out).toHaveLength(2);
    expect(out[1]).toEqual({
      id: "id9",
      password: "x",
      entropy: 42,
      timestamp: 500,
      favorite: false,
      name: "",
    });
  });
  it("les copies suivantes du même mot de passe n'ajoutent rien", () => {
    const base = [e("a", 1)];
    expect(
      addCopiedPassword(base, { password: "x", entropy: 1, alreadyCopied: true }, "z", 5),
    ).toEqual(base);
  });
  it("horodatage absent ou nul : l'heure courante (result.timestamp || Date.now())", () => {
    expect(
      addCopiedPassword([], { password: "x", entropy: 1, alreadyCopied: false }, "i", 777)[0]
        ?.timestamp,
    ).toBe(777);
    expect(
      addCopiedPassword(
        [],
        { password: "x", entropy: 1, timestamp: 0, alreadyCopied: false },
        "i",
        777,
      )[0]?.timestamp,
    ).toBe(777);
  });
  it("ne modifie pas le tableau d'origine", () => {
    const base = [e("a", 1)];
    addCopiedPassword(base, { password: "x", entropy: 1, alreadyCopied: false }, "i", 1);
    expect(base).toHaveLength(1);
  });
});

describe("ids", () => {
  it("horodatage suivi de trois chiffres tirés par la source injectée", () => {
    const calls: number[] = [];
    const id = makeHistoryId(1700000000000, (max) => {
      calls.push(max);
      return 7;
    });
    expect(id).toBe("1700000000000777");
    expect(calls).toEqual([10, 10, 10]);
    expect(
      makeHistoryId(
        5,
        (() => {
          let i = 0;
          return () => i++;
        })(),
      ),
    ).toBe("5012");
  });
});

describe("tri (HistoryPanel.jsx:80-86)", () => {
  // Référence recopiée de l'oracle.
  const oracleSort = (history: HistoryEntry[]) =>
    [...history].sort((a, b) => {
      if (a.favorite && !b.favorite) return -1;
      if (!a.favorite && b.favorite) return 1;
      return b.timestamp - a.timestamp;
    });
  it("favoris d'abord, puis les plus récents ; identique à l'oracle", () => {
    const h = [e("1", 10), e("2", 30, true), e("3", 20), e("4", 5, true), e("5", 40), e("6", 20)];
    expect(sortHistory(h).map((x) => x.id)).toEqual(oracleSort(h).map((x) => x.id));
    expect(sortHistory(h).map((x) => x.id)).toEqual(["2", "4", "5", "3", "6", "1"]);
  });
  it("ne modifie pas l'ordre de stockage", () => {
    const h = [e("1", 10), e("2", 30)];
    sortHistory(h);
    expect(h.map((x) => x.id)).toEqual(["1", "2"]);
  });
});

describe("effacement, favori, renommage, suppression", () => {
  const h = [e("1", 1, true, "garde"), e("2", 2), e("3", 3, true), e("4", 4)];
  it("effacer garde les favoris (HistoryPanel.jsx:73-77)", () => {
    expect(clearKeepingFavorites(h).map((x) => x.id)).toEqual(["1", "3"]);
    expect(clearKeepingFavorites([e("a", 1)])).toEqual([]);
  });
  it("favori bascule dans les deux sens (l.15-20)", () => {
    expect(toggleFavorite(h, "2").find((x) => x.id === "2")?.favorite).toBe(true);
    expect(toggleFavorite(h, "1").find((x) => x.id === "1")?.favorite).toBe(false);
    expect(toggleFavorite(h, "inconnu")).toEqual(h);
  });
  it("renommer enregistre le nom tel quel (l.46-52)", () => {
    expect(renameEntry(h, "2", "  Mon site ").find((x) => x.id === "2")?.name).toBe("  Mon site ");
    expect(renameEntry(h, "1", "").find((x) => x.id === "1")?.name).toBe("");
  });
  it("supprimer retire une entrée (l.10-13)", () => {
    expect(deleteEntry(h, "2").map((x) => x.id)).toEqual(["1", "3", "4"]);
  });
});

describe("beforeunload (App.jsx:38-48)", () => {
  it("avertit seulement si des favoris existent", () => {
    expect(shouldWarnBeforeUnload([])).toBe(false);
    expect(shouldWarnBeforeUnload([e("1", 1)])).toBe(false);
    expect(shouldWarnBeforeUnload([e("1", 1), e("2", 2, true)])).toBe(true);
  });
});

describe("visibilité des mots de passe (HistoryPanel.jsx:29-96)", () => {
  const h = [e("1", 1), e("2", 2)];
  it("bascule d'une entrée", () => {
    const on = toggleVisible(new Set(), "1");
    expect([...on]).toEqual(["1"]);
    expect(toggleVisible(on, "1").size).toBe(0);
  });
  it("œil global : tout afficher, puis tout masquer ; jamais « tout visible » sans entrée", () => {
    expect(areAllVisible([], new Set())).toBe(false);
    expect(areAllVisible(h, new Set(["1"]))).toBe(false);
    const all = toggleAllVisible(h, new Set(["1"]));
    expect([...all].sort()).toEqual(["1", "2"]);
    expect(areAllVisible(h, all)).toBe(true);
    expect(toggleAllVisible(h, all).size).toBe(0);
  });
});

describe("stockage de session", () => {
  it("aller-retour", () => {
    const h = [e("1", 1, true, "x"), e("2", 2)];
    expect(readHistory(serializeHistory(h))).toEqual(h);
  });
  it("absent ou illisible : liste vide", () => {
    expect(readHistory(null)).toEqual([]);
    expect(readHistory("")).toEqual([]);
    expect(readHistory("{x")).toEqual([]);
    expect(readHistory('{"a":1}')).toEqual([]);
  });
  it("favorite et name optionnels à l'origine : défauts false et vide ; entrées sans mot de passe écartées", () => {
    const raw = JSON.stringify([
      { id: "1", password: "p", entropy: 3, timestamp: 4 },
      { id: "2" },
      null,
      [1],
    ]);
    expect(readHistory(raw)).toEqual([
      { id: "1", password: "p", entropy: 3, timestamp: 4, favorite: false, name: "" },
    ]);
  });
});
