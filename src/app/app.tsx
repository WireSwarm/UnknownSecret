// Rôle : racine de l'application au M0 : un en-tête (logo, nom, bascule de thème) et une page vide « Refonte en cours ».
// Contrainte : page provisoire, l'interface réelle arrive en M2 (l'empreinte seule remplacera le logo complet).
import { useTheme } from "@/ui/theme";
import logo from "./logo-unknownsecret.svg";

const THEME_LABEL = { system: "Système", light: "Clair", dark: "Sombre" } as const;

export function App() {
  const choice = useTheme((s) => s.choice);
  const cycle = useTheme((s) => s.cycle);
  const retour = __LIEN_ERP__;

  return (
    <div className="mx-auto flex min-h-dvh max-w-3xl flex-col px-4">
      <header className="net-glass mt-4 flex items-center gap-3 rounded-2xl px-4 py-2">
        <span className="rounded-lg bg-glyph px-2 py-1">
          <img src={logo} alt="" className="h-9 w-auto" />
        </span>
        <h1 className="text-lg font-semibold">UnknownSecret</h1>
        <span className="flex-1" />
        {retour !== "" && (
          <a href={retour} className="text-sm text-muted hover:text-ink">
            Retour à l'ERP
          </a>
        )}
        <button
          type="button"
          onClick={cycle}
          aria-label={`Thème : ${THEME_LABEL[choice]}, changer`}
          data-testid="theme-toggle"
          className="rounded-full bg-fill px-3 py-1 text-sm hover:bg-fill-strong"
        >
          {THEME_LABEL[choice]}
        </button>
      </header>
      <main className="us-enter flex flex-1 items-center justify-center">
        <p className="text-muted">Refonte en cours</p>
      </main>
    </div>
  );
}
