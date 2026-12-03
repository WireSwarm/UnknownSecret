// Rôle : préférences d'affichage du poste (thème, langue), un seul objet JSON sous `unknownsecret:prefs`.
// Contrainte : jamais une donnée du schéma ici, seulement du confort ; un stockage refusé (navigation
// privée, quota) ne casse rien, on retombe sur la valeur par défaut.
import { STORAGE_KEYS } from "@/core/storage-keys";

type PrefBag = Record<string, unknown>;

function readBag(): PrefBag {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEYS.prefs);
    const parsed: unknown = raw === null ? {} : JSON.parse(raw);
    return typeof parsed === "object" && parsed !== null && !Array.isArray(parsed)
      ? (parsed as PrefBag)
      : {};
  } catch {
    return {};
  }
}

/** Lit une préférence, `fallback` si absente ou illisible. */
export function readPref<T>(key: string, fallback: T): T {
  const bag = readBag();
  return key in bag ? (bag[key] as T) : fallback;
}

/** Écrit une préférence ; un refus du navigateur est sans conséquence. */
export function writePref(key: string, value: unknown): void {
  try {
    window.localStorage.setItem(STORAGE_KEYS.prefs, JSON.stringify({ ...readBag(), [key]: value }));
  } catch {
    // Stockage refusé : la préférence vit le temps de la page, c'est voulu.
  }
}
