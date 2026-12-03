// Rôle : vérifie le magasin : chargement tolérant, migration des anciennes clés (jamais supprimées), sauvegarde automatique, actions de l'historique et des préréglages, repli sans stockage.
import { describe, expect, it } from "vitest";

import { DEFAULT_CONFIG, LEGACY_STORAGE_KEYS, STORAGE_KEYS } from "@/core";
import { type KeyValueStore, memoryStore } from "./persistence";

type Memory = ReturnType<typeof memoryStore>;

import { createAppStore, type StoreDeps } from "./store";

function deps(over: Partial<StoreDeps> = {}) {
  const local = (over.local as Memory | undefined) ?? memoryStore();
  const session = (over.session as Memory | undefined) ?? memoryStore();
  let clock = 1_000;
  const langs: string[] = [];
  const full: StoreDeps = {
    local,
    session,
    navigatorLanguage: "en-US",
    now: () => clock++,
    rng: () => 7,
    onLanguage: (l) => langs.push(l),
    ...over,
  };
  return { full, local, session, langs };
}

const legacyParams = JSON.stringify({
  config: { ...DEFAULT_CONFIG, length: 33, targetByteSize: null },
  activeSet: "emojis",
});
const legacyPreset = {
  id: 5,
  name: "Mon réglage",
  activeSet: "ascii",
  config: { ...DEFAULT_CONFIG, length: 20 },
};

describe("chargement et migration", () => {
  it("premier lancement : défauts, jeu nul, langue détectée, rien d'écrit", () => {
    const { full, local } = deps({ navigatorLanguage: "fr-FR" });
    const s = createAppStore(full).getState();
    expect(s.config).toEqual(DEFAULT_CONFIG);
    expect(s.activeSet).toBeNull();
    expect(s.presets).toEqual([]);
    expect(s.history).toEqual([]);
    expect(s.lang).toBe("fr");
    expect(local.data.size).toBe(0);
  });

  it("reprend les anciennes clés quand les nouvelles manquent, sans rien supprimer", () => {
    const local = memoryStore({
      [LEGACY_STORAGE_KEYS.params]: legacyParams,
      [LEGACY_STORAGE_KEYS.presets]: JSON.stringify([legacyPreset]),
      [LEGACY_STORAGE_KEYS.lang]: JSON.stringify("fr"),
    });
    const entry = {
      id: "1",
      password: "abc",
      entropy: 12,
      timestamp: 5,
      favorite: true,
      name: "",
    };
    const session = memoryStore({ [LEGACY_STORAGE_KEYS.history]: JSON.stringify([entry]) });
    const { full, langs } = deps({ local, session });
    const s = createAppStore(full).getState();
    expect(s.config.length).toBe(33);
    expect(s.config.targetByteSize).toBeNull();
    expect(s.activeSet).toBe("emojis");
    expect(s.presets.map((p) => p.name)).toEqual(["Mon réglage"]);
    expect(s.history).toEqual([entry]);
    expect(s.lang).toBe("fr");
    expect(langs).toEqual(["fr"]);
    // Jamais supprimées, et aucune écriture au simple chargement.
    expect(local.data.has(LEGACY_STORAGE_KEYS.params)).toBe(true);
    expect(local.data.has(STORAGE_KEYS.params)).toBe(false);
    expect(session.data.has(LEGACY_STORAGE_KEYS.history)).toBe(true);
  });

  it("une nouvelle clé masque l'ancienne", () => {
    const local = memoryStore({
      [LEGACY_STORAGE_KEYS.params]: legacyParams,
      [STORAGE_KEYS.params]: JSON.stringify({ config: { length: 9 }, activeSet: null }),
      [LEGACY_STORAGE_KEYS.lang]: JSON.stringify("fr"),
      [STORAGE_KEYS.lang]: JSON.stringify("en"),
    });
    const s = createAppStore(deps({ local }).full).getState();
    expect(s.config.length).toBe(9);
    expect(s.lang).toBe("en");
  });

  it("données illisibles : défauts champ par champ, sans lever", () => {
    const local = memoryStore({
      [STORAGE_KEYS.params]: "{pas du json",
      [STORAGE_KEYS.presets]: "42",
      [STORAGE_KEYS.lang]: '"de"',
    });
    const session = memoryStore({ [STORAGE_KEYS.history]: '[null, 3, {"id":1}]' });
    const s = createAppStore(deps({ local, session }).full).getState();
    expect(s.config).toEqual(DEFAULT_CONFIG);
    expect(s.presets).toEqual([]);
    expect(s.history).toEqual([]);
    expect(s.lang).toBe("en");
  });
});

describe("sauvegarde automatique", () => {
  it("écrit sous les nouvelles clés, une tranche à la fois, et relit la même chose", () => {
    const { full, local, session } = deps();
    const store = createAppStore(full);
    store.getState().patchConfig({ length: 64 });
    expect(local.data.has(STORAGE_KEYS.params)).toBe(true);
    expect(local.data.has(STORAGE_KEYS.presets)).toBe(false);
    store.getState().setActiveSet("symbols_set");
    store.getState().savePreset("Un nom");
    store.getState().addCopied({ password: "secret", entropy: 40, alreadyCopied: false });
    store.getState().setLang("fr");
    expect(local.data.has(STORAGE_KEYS.presets)).toBe(true);
    expect(session.data.has(STORAGE_KEYS.history)).toBe(true);
    expect(local.data.get(STORAGE_KEYS.lang)).toBe('"fr"');

    const again = createAppStore(deps({ local, session }).full).getState();
    expect(again.config.length).toBe(64);
    expect(again.activeSet).toBe("symbols_set");
    expect(again.presets.map((p) => p.name)).toEqual(["Un nom"]);
    expect(again.history.map((h) => h.password)).toEqual(["secret"]);
    expect(again.lang).toBe("fr");
  });

  it("un stockage qui refuse tout ne casse rien : l'état vit en mémoire", () => {
    // Le `try/catch` est dans `browserStore` (testé à part) ; ici : un stockage qui rend null et ignore tout.
    const mute: KeyValueStore = { get: () => null, set: () => undefined };
    const store = createAppStore(deps({ local: mute, session: mute }).full);
    store.getState().patchConfig({ length: 12 });
    store.getState().addCopied({ password: "x", entropy: 1, alreadyCopied: false });
    expect(store.getState().config.length).toBe(12);
    expect(store.getState().history).toHaveLength(1);
  });
});

describe("actions (fonctions pures du cœur)", () => {
  it("historique : première copie ajoute, les suivantes non, favori, renommer, supprimer, effacer garde les favoris", () => {
    const store = createAppStore(deps().full);
    const a = () => store.getState();
    a().addCopied({ password: "un", entropy: 10, alreadyCopied: false });
    a().addCopied({ password: "un", entropy: 10, alreadyCopied: true });
    a().addCopied({ password: "deux", entropy: 20, alreadyCopied: false });
    expect(a().history.map((h) => h.password)).toEqual(["un", "deux"]);
    const [first, second] = a().history;
    expect(first?.id).toMatch(/^\d+777$/);
    a().toggleFavorite(first?.id ?? "");
    a().renameEntry(second?.id ?? "", "nom");
    expect(a().history[1]?.name).toBe("nom");
    a().clearHistory();
    expect(a().history.map((h) => h.password)).toEqual(["un"]);
    a().deleteEntry(first?.id ?? "");
    expect(a().history).toEqual([]);
  });

  it("préréglages : sauvegarder (nom rogné, vide refusé), charger, supprimer", () => {
    const store = createAppStore(deps().full);
    const a = () => store.getState();
    expect(a().savePreset("   ")).toBeNull();
    a().patchConfig({ length: 77 });
    a().setActiveSet("symbols_set");
    const created = a().savePreset("  Mien  ");
    expect(created?.name).toBe("Mien");
    a().resetConfig();
    expect(a().config).toEqual(DEFAULT_CONFIG);
    expect(a().activeSet).toBe("ascii");
    if (created) a().loadPreset(created);
    expect(a().config.length).toBe(77);
    expect(a().activeSet).toBe("symbols_set");
    if (created) a().removePreset(created.id);
    expect(a().presets).toEqual([]);
  });

  it("onglet, compteurs de demande, langue", () => {
    const { full, langs } = deps();
    const store = createAppStore(full);
    store.getState().setTab("history");
    expect(store.getState().tab).toBe("history");
    store.getState().requestRegenerate();
    store.getState().requestRegenerate();
    store.getState().requestCopy();
    expect(store.getState().regenerateRequests).toBe(2);
    expect(store.getState().copyRequests).toBe(1);
    store.getState().setLang("fr");
    expect(langs).toEqual(["en", "fr"]);
  });
});

describe("glisser du curseur de longueur (lot M2c)", () => {
  it("part éteint, `setSliderDrag` pose l'état que la carte de sortie lira, sans toucher à la configuration", () => {
    const { full } = deps();
    const store = createAppStore(full);
    expect(store.getState().sliderDrag).toEqual({ active: false, length: 0 });
    const config = store.getState().config;
    store.getState().setSliderDrag({ active: true, length: 33 });
    expect(store.getState().sliderDrag).toEqual({ active: true, length: 33 });
    expect(store.getState().config).toBe(config);
    store.getState().setSliderDrag({ active: false, length: 33 });
    expect(store.getState().sliderDrag.active).toBe(false);
  });
});
