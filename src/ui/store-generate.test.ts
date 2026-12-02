// Rôle : vérifie la tranche « mot de passe courant » du magasin : génération depuis la configuration, garde anti-course, « Limiter à 72 octets », ouverture des statistiques.
import { describe, expect, it } from "vitest";

import { cryptoRandomInt, DEFAULT_CONFIG } from "@/core";
import { memoryStore } from "./persistence";
import { createAppStore, startAutoGenerate } from "./store";

function make() {
  return createAppStore({
    local: memoryStore(),
    session: memoryStore(),
    navigatorLanguage: "fr",
    now: () => 1,
    rng: cryptoRandomInt,
  });
}

const bytes = (s: string) => new TextEncoder().encode(s).length;

describe("génération du mot de passe courant", () => {
  it("premier lancement : mode octets 72, mot de passe de 72 octets", async () => {
    const store = make();
    expect(store.getState().result.password).toBe("");
    await store.getState().generate();
    expect(bytes(store.getState().result.password)).toBe(72);
  });

  it("garde anti-course : le dernier tirage lancé gagne", async () => {
    const store = make();
    store.getState().patchConfig({ targetByteSize: null, length: 5 });
    const first = store.getState().generate();
    store.getState().patchConfig({ length: 9 });
    const second = store.getState().generate();
    await Promise.all([first, second]);
    expect([...store.getState().result.password]).toHaveLength(9);
  });

  it("« Limiter à 72 octets » active le mode octets à 72", () => {
    const store = make();
    store.getState().setConfig({ ...DEFAULT_CONFIG, targetByteSize: null, length: 100 });
    store.getState().fixBcrypt();
    expect(store.getState().config.targetByteSize).toBe(72);
  });

  it("génère au démarrage et à chaque changement de configuration", async () => {
    const store = make();
    const stop = startAutoGenerate(store);
    await new Promise((r) => setTimeout(r, 20));
    expect(store.getState().result.password).not.toBe("");
    store.getState().patchConfig({ targetByteSize: null, length: 7 });
    await new Promise((r) => setTimeout(r, 20));
    expect([...store.getState().result.password]).toHaveLength(7);
    stop();
  });

  it("statistiques fermées par défaut, bascule et vérification Unicode repliée", () => {
    const store = make();
    expect(store.getState().statsOpen).toBe(false);
    expect(store.getState().unicodeCheckOpen).toBe(false);
    store.getState().toggleStats();
    expect(store.getState().statsOpen).toBe(true);
  });
});
