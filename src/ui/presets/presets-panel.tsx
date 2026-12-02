// Rôle : emplacement de l'écran « préréglages » (lot M2e) : texte provisoire, à remplacer par le vrai composant sans toucher à la mise en page.
// Contrainte : ce fichier appartient au lot qui livre l'écran ; la coquille ne l'importe que par son nom.
import { useT } from "../i18n";
import { Slot } from "../kit/slot";

export function PresetsPanel() {
  const t = useT();
  return <Slot id="presets" title={t("slot_presets")} />;
}
