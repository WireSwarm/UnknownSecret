// Rôle : vérifie le placement du popover d'aide (décalage d'origine, bornes de la fenêtre) et ses constantes.
import { describe, expect, it } from "vitest";

import { HELP_CLOSE_DELAY_MS, POPOVER_WIDTH, placePopover } from "./popover-position";

describe("placePopover", () => {
  it("s'ouvre 5 px sous le bouton, décalé de 240 px vers la gauche", () => {
    expect(placePopover({ left: 600, bottom: 100 }, 1440)).toEqual({ top: 105, left: 360 });
  });
  it("ne sort pas à gauche", () => {
    expect(placePopover({ left: 100, bottom: 0 }, 1440).left).toBe(10);
  });
  it("ne sort pas à droite sur un petit écran", () => {
    const { left } = placePopover({ left: 380, bottom: 0 }, 390);
    expect(left + POPOVER_WIDTH).toBeLessThanOrEqual(380);
  });
  it("garde le délai de fermeture de l'ancien outil", () => {
    expect(HELP_CLOSE_DELAY_MS).toBe(600);
  });
});
