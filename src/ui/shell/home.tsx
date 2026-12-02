// Rôle : mise en page d'accueil des écrans (parité P4 et P44) : une colonne, puis deux colonnes 5.2fr et 3fr dès 1100 px ; gauche = carte de sortie, statistiques, préréglages, vérification Unicode ; droite = onglets.
// Contrainte : chaque écran est un composant dans son propre fichier (src/ui/output, stats, presets, unicode-check, config, history) pour que les lots suivants travaillent sans conflit.
import { OutputCard } from "../output/output-card";
import { PresetsPanel } from "../presets/presets-panel";
import { StatsPanel } from "../stats/stats-panel";
import { UnicodeCheckCard } from "../unicode-check/unicode-check-card";
import { RightTabs } from "./right-tabs";

export function Home() {
  return (
    <main className="us-enter mx-auto grid w-full max-w-page grid-cols-1 gap-6 wide:grid-cols-[minmax(0,5.2fr)_minmax(0,3fr)]">
      <div className="flex min-w-0 flex-col gap-6">
        <OutputCard />
        <StatsPanel />
        <PresetsPanel />
        <UnicodeCheckCard />
      </div>
      <RightTabs />
    </main>
  );
}
