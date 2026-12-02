// Rôle : avertissement du navigateur à la fermeture de l'onglet tant que des favoris existent dans l'historique (parité P40).
// Contrainte : même comportement que l'ancien outil (`preventDefault` et `returnValue` vides), aucun message personnalisé.

import type { HistoryEntry } from "@/core";
import { shouldWarnBeforeUnload } from "@/core";

/** Branche l'avertissement sur `target`; `history()` lit l'historique courant à chaque fermeture. Rend de quoi le retirer. */
export function startBeforeUnload(
  history: () => readonly HistoryEntry[],
  target: Pick<Window, "addEventListener" | "removeEventListener">,
): () => void {
  const onUnload = (event: BeforeUnloadEvent) => {
    if (!shouldWarnBeforeUnload(history())) return;
    event.preventDefault();
    event.returnValue = "";
  };
  target.addEventListener("beforeunload", onUnload);
  return () => target.removeEventListener("beforeunload", onUnload);
}
