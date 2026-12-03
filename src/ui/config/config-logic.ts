// Rôle : règles d'interface pures du panneau Configuration (apparence d'un jeu, tooltips, position du popover, longueur affichée, validation d'un champ à l'Entrée ou à la perte de focus).
// Contrainte : sans React ni DOM (testable seul) ; chaque règle reprend l'origine (`origin/main`, v1.0.2, `1c6a2d4`), `GeneratorPanel.jsx` et `HelpPopover.jsx`, référence de ligne en commentaire.
import type { NestedSet } from "@/core";

export type SetLook = "active" | "hover" | "included" | "child" | "idle";
export type SetScale = "hover" | "included" | "none";

/**
 * Apparence d'une capsule de jeu (l.1609-1657) : fond, texte, trait et halo suivent actif, puis survolé, puis inclus,
 * puis enfant ; l'échelle suit survolé (1.08) puis inclus (1.02), même sur le jeu actif.
 */
export function setAppearance(
  highlight: "active" | "included" | "child" | null,
  isHovered: boolean,
): { look: SetLook; scale: SetScale } {
  const look: SetLook =
    highlight === "active"
      ? "active"
      : isHovered
        ? "hover"
        : highlight === "included"
          ? "included"
          : highlight === "child"
            ? "child"
            : "idle";
  const scale: SetScale = isHovered ? "hover" : highlight === "included" ? "included" : "none";
  return { look, scale };
}

/** Infobulle d'une capsule ou de l'étiquette ASCII : description, retour à la ligne, taille et « caractères » (l.1573 et 1606). */
export function sizeTooltip(description: string, size: number | undefined, unit: string): string {
  return `${description}\n${size?.toLocaleString() || "?"} ${unit}`;
}

/** Les cinq jeux, du plus grand au plus petit (`[...SETS_ORDER].reverse()`, l.1595). */
export function reversed(order: readonly NestedSet[]): NestedSet[] {
  return [...order].reverse();
}

/** Position du popover (`HelpPopover.jsx:55-60`) : 5 px sous le bouton, 240 px à gauche de lui, jamais à moins de 10 px du bord. */
export function helpPlacement(
  rect: { bottom: number; left: number },
  scrollX: number,
): { top: number; left: number } {
  return { top: rect.bottom + 5, left: Math.max(10, rect.left + scrollX - 240) };
}

/** Délai de fermeture du popover hors survol (`HelpPopover.jsx:92`). */
export const HELP_CLOSE_MS = 600;

/** Un champ édité en place se valide à Entrée ou à la perte de focus (l.549 et 564). */
export function isCommit(type: string, key: string): boolean {
  return key === "Enter" || type === "blur";
}

/** Longueur réelle affichée entre parenthèses en longueur aléatoire : points de code du mot de passe (l.1497). */
export function actualLength(password: string | undefined): number {
  return password ? [...password].length : 0;
}

/**
 * Longueur du curseur après un tirage (l.452) : en mode octets, il se cale sur la longueur du mot de passe (unités UTF-16,
 * comme l'oracle) ; sinon rien ne change.
 */
export function sliderLengthAfterGeneration(
  targetByteSize: number | null,
  password: string,
): number | null {
  return targetByteSize && password ? password.length : null;
}
