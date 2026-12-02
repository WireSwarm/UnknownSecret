// Rôle : magasin Zustand unique de l'outil (configuration et jeu actif, préréglages, historique de session, langue, onglet, demandes d'action) avec chargement tolérant, migration des anciennes clés et sauvegarde automatique.
// Contrainte : toutes les transformations sont les fonctions pures de `src/core` ; ce fichier ne fait que les brancher au stockage. Les anciennes clés sont lues si la nouvelle manque, jamais supprimées.
import { create } from "zustand";

import {
  type ActiveSet,
  addCopiedPassword,
  applyPreset,
  type Config,
  type CopiedPassword,
  clearKeepingFavorites,
  cryptoRandomInt,
  defaultConfig,
  deleteEntry,
  deletePreset,
  type HistoryEntry,
  type Language,
  LEGACY_STORAGE_KEYS,
  makeHistoryId,
  type Preset,
  type PresetId,
  type RandomInt,
  readHistory,
  readPresets,
  readSavedParams,
  readWithLegacy,
  renameEntry,
  resolveLanguage,
  STORAGE_KEYS,
  saveCurrentAsPreset,
  savedPresetId,
  serializeHistory,
  serializeLanguage,
  serializePresets,
  serializeSavedParams,
  toggleFavorite,
} from "@/core";
import { browserStore, type KeyValueStore } from "./persistence";

export type Tab = "config" | "history";
export const TABS: readonly Tab[] = ["config", "history"];

/** Ce que le magasin demande à l'extérieur : stockages, langue du navigateur, horloge, aléa. */
export interface StoreDeps {
  local: KeyValueStore;
  session: KeyValueStore;
  navigatorLanguage: string | undefined;
  now: () => number;
  rng: RandomInt;
  /** Appelé à chaque changement de langue (production : pose `<html lang>`). */
  onLanguage?: (lang: Language) => void;
}

export interface AppState {
  lang: Language;
  config: Config;
  activeSet: ActiveSet | null;
  presets: Preset[];
  history: HistoryEntry[];
  tab: Tab;
  /** Compteurs de demandes : les écrans de sortie les observent (régénérer, copier) sans que la coquille les connaisse. */
  regenerateRequests: number;
  copyRequests: number;

  setLang(lang: Language): void;
  setTab(tab: Tab): void;
  setConfig(config: Config): void;
  patchConfig(patch: Partial<Config>): void;
  setActiveSet(activeSet: ActiveSet | null): void;
  resetConfig(): void;
  /** Sauvegarde la configuration courante sous un nom ; rend le préréglage créé (`null` si le nom est vide). */
  savePreset(name: string): Preset | null;
  loadPreset(preset: Preset): void;
  removePreset(id: PresetId): void;
  setPresets(presets: Preset[]): void;
  /** Première copie d'un mot de passe = ajout à l'historique ; les suivantes ne font rien. */
  addCopied(copied: CopiedPassword): void;
  toggleFavorite(id: string): void;
  renameEntry(id: string, name: string): void;
  deleteEntry(id: string): void;
  clearHistory(): void;
  requestRegenerate(): void;
  requestCopy(): void;
  /** Dernier mot de passe copié (mémoire de la session, jamais enregistrée) : sert à n'ajouter qu'une fois à l'historique. */
  lastCopied: string | null;
  /**
   * À appeler à chaque copie du mot de passe affiché : la PREMIÈRE copie d'un mot de passe donné l'ajoute à
   * l'historique, les suivantes ne font rien. Rend `true` si une entrée a été ajoutée.
   */
  recordCopy(password: string, entropy: number): boolean;
  /** À appeler à chaque génération : le nouveau mot de passe n'a pas encore été copié (`setHasBeenCopied(false)`, l'oracle). */
  resetCopied(): void;
}

/** Fabrique un magasin sur les dépendances données (les tests passent des stockages en mémoire). */
export function createAppStore(deps: StoreDeps) {
  const { local, session } = deps;
  const saved = readSavedParams(
    readWithLegacy(local.get, STORAGE_KEYS.params, LEGACY_STORAGE_KEYS.params),
  );
  const lang = resolveLanguage(
    readWithLegacy(local.get, STORAGE_KEYS.lang, LEGACY_STORAGE_KEYS.lang),
    deps.navigatorLanguage,
  );
  deps.onLanguage?.(lang);

  const store = create<AppState>()((set, get) => ({
    lang,
    config: saved.config,
    activeSet: saved.activeSet,
    presets: readPresets(
      readWithLegacy(local.get, STORAGE_KEYS.presets, LEGACY_STORAGE_KEYS.presets),
    ),
    history: readHistory(
      readWithLegacy(session.get, STORAGE_KEYS.history, LEGACY_STORAGE_KEYS.history),
    ),
    tab: "config",
    regenerateRequests: 0,
    copyRequests: 0,
    lastCopied: null,

    setLang: (next) => {
      local.set(STORAGE_KEYS.lang, serializeLanguage(next));
      deps.onLanguage?.(next);
      set({ lang: next });
    },
    setTab: (tab) => set({ tab }),
    setConfig: (config) => set({ config }),
    patchConfig: (patch) => set({ config: { ...get().config, ...patch } }),
    setActiveSet: (activeSet) => set({ activeSet }),
    resetConfig: () => set({ config: defaultConfig(), activeSet: null }),
    savePreset: (name) => {
      const { presets, created } = saveCurrentAsPreset(
        get().presets,
        name,
        get().config,
        get().activeSet,
        savedPresetId(deps.now()),
      );
      if (created) set({ presets });
      return created;
    },
    loadPreset: (preset) => set(applyPreset(preset)),
    removePreset: (id) => set({ presets: deletePreset(get().presets, id) }),
    setPresets: (presets) => set({ presets }),
    addCopied: (copied) => {
      const now = deps.now();
      set({ history: addCopiedPassword(get().history, copied, makeHistoryId(now, deps.rng), now) });
    },
    toggleFavorite: (id) => set({ history: toggleFavorite(get().history, id) }),
    renameEntry: (id, name) => set({ history: renameEntry(get().history, id, name) }),
    deleteEntry: (id) => set({ history: deleteEntry(get().history, id) }),
    clearHistory: () => set({ history: clearKeepingFavorites(get().history) }),
    requestRegenerate: () => set({ regenerateRequests: get().regenerateRequests + 1 }),
    requestCopy: () => set({ copyRequests: get().copyRequests + 1 }),
    recordCopy: (password, entropy) => {
      const already = get().lastCopied === password;
      set({ lastCopied: password });
      if (already) return false;
      get().addCopied({ password, entropy, timestamp: deps.now(), alreadyCopied: false });
      return true;
    },
    resetCopied: () => set({ lastCopied: null }),
  }));

  // Sauvegarde automatique : une tranche n'est réécrite que si elle a changé.
  store.subscribe((state, prev) => {
    if (state.config !== prev.config || state.activeSet !== prev.activeSet) {
      local.set(
        STORAGE_KEYS.params,
        serializeSavedParams({ config: state.config, activeSet: state.activeSet }),
      );
    }
    if (state.presets !== prev.presets)
      local.set(STORAGE_KEYS.presets, serializePresets(state.presets));
    if (state.history !== prev.history)
      session.set(STORAGE_KEYS.history, serializeHistory(state.history));
  });

  return store;
}

/** Magasin de l'application, branché sur le navigateur (stockages tolérants, `crypto` pour les identifiants). */
export const useApp = createAppStore({
  local: browserStore("local"),
  session: browserStore("session"),
  navigatorLanguage: typeof navigator === "undefined" ? undefined : navigator.language,
  now: () => Date.now(),
  rng: cryptoRandomInt,
  onLanguage: (lang) => {
    if (typeof document !== "undefined") document.documentElement.lang = lang;
  },
});
