// Rôle : emplacement de l'écran « vérification Unicode » (lot M2d) : texte provisoire, à remplacer par le vrai composant sans toucher à la mise en page.
// Contrainte : ce fichier appartient au lot qui livre l'écran ; la coquille ne l'importe que par son nom.
import { useT } from "../i18n";
import { Slot } from "../kit/slot";

export function UnicodeCheckCard() {
  const t = useT();
  return <Slot id="unicode-check" title={t("slot_unicode_check")} />;
}
