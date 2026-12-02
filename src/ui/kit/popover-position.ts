// Rôle : géométrie pure du popover d'aide (position, bornes de la fenêtre) et délai de fermeture.
// Contrainte : sans DOM ; mêmes réglages que l'ancien `HelpPopover` (largeur 280, 5 px sous le bouton, 600 ms), plus un cadrage dans la fenêtre.

/** Largeur du popover, en px (l'ancien outil : 280). */
export const POPOVER_WIDTH = 280;
/** Délai avant fermeture quand la souris quitte le bouton ou le popover (ms). */
export const HELP_CLOSE_DELAY_MS = 600;
const GAP = 5;
const MARGIN = 10;
/** Décalage horizontal de l'ancien outil : le popover s'ouvre vers la gauche du bouton. */
const LEFT_SHIFT = 240;

export interface PopoverPlace {
  top: number;
  left: number;
}

/** Place le popover sous le bouton, décalé vers la gauche comme à l'origine, sans jamais sortir de la fenêtre. */
export function placePopover(
  trigger: { left: number; bottom: number },
  viewportWidth: number,
): PopoverPlace {
  const maxLeft = Math.max(MARGIN, viewportWidth - POPOVER_WIDTH - MARGIN);
  return {
    top: trigger.bottom + GAP,
    left: Math.min(maxLeft, Math.max(MARGIN, trigger.left - LEFT_SHIFT)),
  };
}
