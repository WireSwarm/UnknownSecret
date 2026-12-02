// Rôle : résolution pure du thème affiché (choix du poste et préférence du système), sans DOM.
export type ThemeChoice = "system" | "light" | "dark";
export type Theme = "light" | "dark";

/** Thème affiché pour un choix donné ; `systemDark` est la préférence du système. */
export function resolveTheme(choice: ThemeChoice, systemDark: boolean): Theme {
  return choice === "system" ? (systemDark ? "dark" : "light") : choice;
}
