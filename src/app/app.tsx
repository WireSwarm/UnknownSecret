// Rôle : racine de l'application : en-tête, mise en page d'accueil, dialogues (palette, aide, à propos, confirmations) et toasts.
// Contrainte : l'état est dans le magasin (`src/ui/store.ts`) ; ce fichier ne fait qu'assembler.
import { ConfirmHost } from "@/ui/kit/confirm";
import { Toasts } from "@/ui/kit/toasts";
import { About } from "@/ui/shell/about";
import { GlobalEffects } from "@/ui/shell/global-keys";
import { Header } from "@/ui/shell/header";
import { Home } from "@/ui/shell/home";
import { Palette } from "@/ui/shell/palette";
import { ShortcutsDialog } from "@/ui/shell/shortcuts-dialog";

export function App() {
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-page flex-col gap-6 px-4 py-4">
      <Header />
      <Home />
      <GlobalEffects />
      <Palette />
      <ShortcutsDialog />
      <About />
      <ConfirmHost />
      <Toasts />
    </div>
  );
}
