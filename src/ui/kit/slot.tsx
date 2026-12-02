// Rôle : emplacement provisoire d'un écran des lots suivants : carte nommée au texte discret, remplacée par le vrai composant.
// Contrainte : chaque écran vit dans son propre fichier ; ce composant n'est que son contenu d'attente.
import { useT } from "../i18n";
import { GlassCard } from "./glass-card";

export function Slot({ title, id, bare }: { title: string; id: string; bare?: boolean }) {
  const t = useT();
  if (bare) {
    return (
      <div data-slot={id} className="flex min-h-24 flex-col justify-center gap-1 p-4">
        <h2 className="text-sm font-semibold">{title}</h2>
        <p className="text-xs text-muted">{t("slot_pending")}</p>
      </div>
    );
  }
  return (
    <GlassCard
      aria-label={title}
      data-slot={id}
      className="flex min-h-24 flex-col justify-center gap-1"
    >
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="text-xs text-muted">{t("slot_pending")}</p>
    </GlassCard>
  );
}
