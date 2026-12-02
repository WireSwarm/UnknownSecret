// Rôle : affichage PROVISOIRE du mot de passe courant (clair, bouton régénérer, bouton statistiques) pour faire vivre les écrans du lot M2d.
// Contrainte : à SUPPRIMER avec la carte de sortie du lot M2b ; aucune mise en forme finale ici.
import { useT } from "../i18n";
import { Capsule } from "../kit/button";
import { GlassCard } from "../kit/glass-card";
import { IconButton } from "../kit/icon-button";
import { useApp } from "../store";

export function ProvisionalOutput() {
  const t = useT();
  const password = useApp((s) => s.result.password);
  const statsOpen = useApp((s) => s.statsOpen);
  const toggleStats = useApp((s) => s.toggleStats);
  const generate = useApp((s) => s.generate);
  return (
    <GlassCard
      aria-label={t("provisional_label")}
      data-testid="provisional-output"
      className="flex flex-col gap-3"
    >
      <Capsule tone="warn" className="self-start">
        {t("provisional_label")}
      </Capsule>
      <pre
        data-testid="provisional-password"
        className="max-h-40 overflow-auto whitespace-pre-wrap break-all font-secret text-sm"
      >
        {password}
      </pre>
      <div className="flex gap-2">
        <IconButton
          icon="dice"
          label={t("regenerate")}
          data-testid="provisional-regenerate"
          onClick={() => void generate()}
        />
        <IconButton
          icon="stats"
          label={t("toggle_statistics")}
          data-testid="provisional-stats"
          pressed={statsOpen}
          onClick={toggleStats}
        />
      </div>
    </GlassCard>
  );
}
