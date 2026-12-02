// Rôle : contrôleur de la triple confirmation « Effacer » (Effacer, Sûr ?, VRAIMENT ?) avec remise à zéro après 3 s à chaque étape.
// Contrainte : les transitions sont celles du cœur (`advanceClearConfirm`) ; le minuteur est injectable pour les tests.
import { advanceClearConfirm, CLEAR_CONFIRM_RESET_MS } from "@/core";

export type ClearLevel = 0 | 1 | 2;

export interface ClearConfirmDeps {
  /** Niveau courant à afficher (0 normal, 1 « Sûr ? », 2 « VRAIMENT ? »). */
  onLevel: (level: ClearLevel) => void;
  /** Troisième appui : effacer pour de bon. */
  onClear: () => void;
  setTimer?: (fn: () => void, ms: number) => unknown;
  clearTimer?: (handle: unknown) => void;
}

export interface ClearConfirm {
  press(): void;
  /** Annule le minuteur en attente (démontage). */
  dispose(): void;
  level(): ClearLevel;
}

export function createClearConfirm(deps: ClearConfirmDeps): ClearConfirm {
  const setTimer = deps.setTimer ?? ((fn, ms) => setTimeout(fn, ms));
  const clearTimer = deps.clearTimer ?? ((h) => clearTimeout(h as ReturnType<typeof setTimeout>));
  let level: ClearLevel = 0;
  let handle: unknown = null;

  const stop = () => {
    if (handle !== null) clearTimer(handle);
    handle = null;
  };

  return {
    press() {
      const next = advanceClearConfirm(level);
      stop();
      level = next.level;
      deps.onLevel(level);
      if (next.cleared) {
        deps.onClear();
        return;
      }
      handle = setTimer(() => {
        handle = null;
        level = 0;
        deps.onLevel(0);
      }, CLEAR_CONFIRM_RESET_MS);
    },
    dispose: stop,
    level: () => level,
  };
}
