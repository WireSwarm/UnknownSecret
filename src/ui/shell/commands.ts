// Rôle : exécute une commande de la table des raccourcis (touche ou palette) en agissant sur les magasins ; point unique pour que les deux chemins fassent la même chose.
// Contrainte : « Régénérer » et « Copier » ne font qu'incrémenter un compteur de demande du magasin ; l'écran de sortie (lot M2b) le consomme.
import type { Command } from "../shortcuts";
import { useApp } from "../store";
import { useTheme } from "../theme";
import { useOverlays } from "./overlays";

export const REPO_URL = "https://github.com/WireSwarm/UnknownSecret";

/** Langue vers laquelle bascule la commande « changer de langue ». */
export const otherLang = (lang: "fr" | "en"): "fr" | "en" => (lang === "fr" ? "en" : "fr");

export function runCommand(command: Command): void {
  const app = useApp.getState();
  const overlays = useOverlays.getState();
  switch (command.kind) {
    case "palette":
      overlays.setPalette(!overlays.palette);
      break;
    case "help":
      overlays.setHelp(!overlays.help);
      break;
    case "tab":
      app.setTab(command.tab);
      break;
    case "theme":
      useTheme.getState().cycle();
      break;
    case "lang":
      app.setLang(otherLang(app.lang));
      break;
    case "regenerate":
      app.requestRegenerate();
      break;
    case "copy":
      app.requestCopy();
      break;
  }
}
