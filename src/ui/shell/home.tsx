// Rôle : mise en page d'accueil des écrans (parité P4 et P44) : une colonne, puis deux colonnes 5.2fr et 3fr dès 1100 px ; gauche = carte de sortie (statistiques dépliables dedans), préréglages, vérification Unicode ; droite = onglets.
// Contrainte : cadre repris de l'origine (`origin/main`, v1.0.2, `1c6a2d4`), `App.css` (`.app-main`, 98 % de large, 1300 px au plus, 6 rem sous le haut de page) ; chaque écran est un composant dans son propre fichier.
import { OutputCard } from "../output/output-card";
import { PresetsPanel } from "../presets/presets-panel";
import { UnicodeCheckCard } from "../unicode-check/unicode-check-card";
import { RightTabs } from "./right-tabs";

export function Home() {
  return (
    <main className="us-enter fid-page">
      <section className="min-w-0">
        <div className="flex flex-col gap-6">
          <OutputCard />
          <PresetsPanel />
          <UnicodeCheckCard />
        </div>
      </section>
      <RightTabs />
    </main>
  );
}
