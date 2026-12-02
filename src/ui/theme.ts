// Rôle : thème clair, sombre ou système : suit le système par défaut, choix mémorisé sur le poste.
// Contrainte : le thème résolu est TOUJOURS posé en `data-theme` sur <html> (y compris en mode système),
// donc la feuille n'a qu'un sélecteur sombre ; on le pose avant le premier rendu (pas de flash).
import { create } from "zustand";

import { readPref, writePref } from "./prefs";
import { resolveTheme, type Theme, type ThemeChoice } from "./theme-resolve";

export type { Theme, ThemeChoice };

const CHOICES: readonly ThemeChoice[] = ["system", "light", "dark"];
const media = () => window.matchMedia?.("(prefers-color-scheme: dark)");

const resolve = (c: ThemeChoice): Theme => resolveTheme(c, media()?.matches ?? false);

interface ThemeState {
  choice: ThemeChoice;
  theme: Theme;
  /** Pose un choix (clair, sombre, système) et le mémorise. */
  setChoice(choice: ThemeChoice): void;
  /** Passe au choix suivant : système, clair, sombre. */
  cycle(): void;
}

const apply = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
};

/** Store du thème : `theme` est le thème affiché, `choice` ce que le poste a demandé. */
export const useTheme = create<ThemeState>((set, get) => {
  const stored = readPref<ThemeChoice>("theme", "system");
  const choice = CHOICES.includes(stored) ? stored : "system";
  return {
    choice,
    theme: resolve(choice),
    setChoice: (next) => {
      writePref("theme", next);
      const theme = resolve(next);
      apply(theme);
      set({ choice: next, theme });
    },
    cycle: () => {
      const i = CHOICES.indexOf(get().choice);
      get().setChoice(CHOICES[(i + 1) % CHOICES.length] as ThemeChoice);
    },
  };
});

/** Pose le thème au démarrage et suit le système tant que le poste n'a rien forcé. */
export function startTheme(): void {
  apply(useTheme.getState().theme);
  media()?.addEventListener("change", () => {
    const s = useTheme.getState();
    if (s.choice !== "system") return;
    const t = resolve("system");
    apply(t);
    useTheme.setState({ theme: t });
  });
}
