// Rôle : historique de session (entrée, ajout à la copie, tri, favoris, renommage, effacement qui garde les favoris).
// Contrainte : fonctions pures sur des tableaux ; ids et dates injectés ; règle `beforeunload` (des favoris existent).
import * as z from "zod";

/** Une entrée : `{ id, password, entropy, timestamp, favorite, name }` (`App.jsx:21-28`). */
export const HistoryEntrySchema = z.object({
  id: z.string(),
  password: z.string(),
  entropy: z.number(),
  timestamp: z.number(),
  favorite: z.boolean(),
  name: z.string(),
});
export type HistoryEntry = z.infer<typeof HistoryEntrySchema>;

/** Tirage d'un entier dans `[0, maxExclusive)` (même contrat que `unicode-check.ts`). */
type RandomInt = (maxExclusive: number) => number;

/**
 * Identifiant : l'horodatage suivi de trois chiffres tirés, comme `Date.now().toString() + 3 chiffres`
 * (`App.jsx:22`), mais avec une source injectée (production : `crypto`).
 */
export function makeHistoryId(now: number, rng: RandomInt): string {
  return `${now}${rng(10)}${rng(10)}${rng(10)}`;
}

/** Lit `sessionStorage.password_history` : liste vide si absente ou illisible, entrées invalides écartées. */
export function readHistory(raw: string | null | undefined): HistoryEntry[] {
  if (!raw) return [];
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return [];
  }
  if (!Array.isArray(parsed)) return [];
  const out: HistoryEntry[] = [];
  for (const item of parsed) {
    if (typeof item !== "object" || item === null || Array.isArray(item)) continue;
    const bag = item as Record<string, unknown>;
    const entry = HistoryEntrySchema.safeParse({
      ...bag,
      favorite: typeof bag.favorite === "boolean" ? bag.favorite : false,
      name: typeof bag.name === "string" ? bag.name : "",
    });
    if (entry.success) out.push(entry.data);
  }
  return out;
}

export function serializeHistory(history: readonly HistoryEntry[]): string {
  return JSON.stringify(history);
}

/** Ce que l'interface transmet à la copie (`GeneratorPanel.jsx:473-486`). */
export type CopiedPassword = {
  password: string;
  entropy: number;
  timestamp?: number;
  /** `true` si ce mot de passe a déjà été copié : pas de doublon dans l'historique. */
  alreadyCopied: boolean;
};

/**
 * Ajout à la copie (`handleGeneratedPasswordCopy`, `App.jsx:18-31`) : la première copie d'un mot de
 * passe l'ajoute en fin de liste, les suivantes ne font rien. L'horodatage absent ou nul vaut `now`.
 */
export function addCopiedPassword(
  history: readonly HistoryEntry[],
  copied: CopiedPassword,
  id: string,
  now: number,
): HistoryEntry[] {
  if (copied.alreadyCopied) return [...history];
  return [
    ...history,
    {
      id,
      password: copied.password,
      entropy: copied.entropy,
      timestamp: copied.timestamp || now,
      favorite: false,
      name: "",
    },
  ];
}

/** Tri d'affichage : favoris d'abord, puis les plus récents (`HistoryPanel.jsx:80-86`). Stable. */
export function sortHistory(history: readonly HistoryEntry[]): HistoryEntry[] {
  return [...history].sort((a, b) => {
    if (a.favorite && !b.favorite) return -1;
    if (!a.favorite && b.favorite) return 1;
    return b.timestamp - a.timestamp;
  });
}

/** Effacer : tout part sauf les favoris (`HistoryPanel.jsx:73-77`). */
export function clearKeepingFavorites(history: readonly HistoryEntry[]): HistoryEntry[] {
  return history.filter((h) => h.favorite);
}

export function deleteEntry(history: readonly HistoryEntry[], id: string): HistoryEntry[] {
  return history.filter((h) => h.id !== id);
}

export function toggleFavorite(history: readonly HistoryEntry[], id: string): HistoryEntry[] {
  return history.map((h) => (h.id === id ? { ...h, favorite: !h.favorite } : h));
}

/** Renommer : le nom est enregistré tel quel, sans rognage (`HistoryPanel.jsx:46-52`). */
export function renameEntry(
  history: readonly HistoryEntry[],
  id: string,
  name: string,
): HistoryEntry[] {
  return history.map((h) => (h.id === id ? { ...h, name } : h));
}

/** `beforeunload` : l'avertissement du navigateur n'a lieu que s'il existe au moins un favori (`App.jsx:38-48`). */
export function shouldWarnBeforeUnload(history: readonly HistoryEntry[]): boolean {
  return history.some((h) => h.favorite);
}

/** Bascule la visibilité d'une entrée dans l'ensemble des mots de passe affichés (`HistoryPanel.jsx:29-39`). */
export function toggleVisible(visible: ReadonlySet<string>, id: string): Set<string> {
  const next = new Set(visible);
  if (next.has(id)) next.delete(id);
  else next.add(id);
  return next;
}

/** Œil global : tout est affiché, et seulement s'il y a des entrées (`HistoryPanel.jsx:88`). */
export function areAllVisible(
  history: readonly HistoryEntry[],
  visible: ReadonlySet<string>,
): boolean {
  return history.length > 0 && visible.size === history.length;
}

/** Œil global : si tout est affiché on masque tout, sinon on affiche tout (`HistoryPanel.jsx:90-96`). */
export function toggleAllVisible(
  history: readonly HistoryEntry[],
  visible: ReadonlySet<string>,
): Set<string> {
  return areAllVisible(history, visible) ? new Set() : new Set(history.map((h) => h.id));
}
