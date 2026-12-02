// Rôle : emplacement de l'écran « carte de sortie » (lot M2b) : texte provisoire, à remplacer par le vrai composant sans toucher à la mise en page.
// Contrainte : ce fichier appartient au lot qui livre l'écran ; la coquille ne l'importe que par son nom. `provisional.tsx` (lot M2d) disparaît avec lui.
import { useT } from "../i18n";
import { Slot } from "../kit/slot";
import { ProvisionalOutput } from "./provisional";

export function OutputCard() {
  const t = useT();
  return (
    <>
      <Slot id="output" title={t("slot_output")} />
      <ProvisionalOutput />
    </>
  );
}
