// Rôle : dialogue modal natif de l'application (titre, bouton fermer), base de la palette, de l'aide, de « À propos » et des confirmations.
// Contrainte : `<dialog>` natif : focus piégé et Échap gérés par le navigateur ; les raccourcis nus ignorent un dialogue (shortcuts.ts).
import { type ReactNode, useEffect, useRef } from "react";

import { useT } from "../i18n";
import { Icon } from "../icons";

/** Ouvre ou ferme un `<dialog>` selon `open`. */
export function useDialogOpen(ref: React.RefObject<HTMLDialogElement | null>, open: boolean) {
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [ref, open]);
}

/** Dialogue modal ; `open` le pilote, `onClose` est appelé à la fermeture (Échap, croix, clic dehors). */
export function Modal(props: {
  title: string;
  open: boolean;
  onClose: () => void;
  children: ReactNode;
  /** Largeur max (classe Tailwind), `max-w-3xl` par défaut. */
  widthClass?: string;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const t = useT();
  useDialogOpen(ref, props.open);
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: le clic sur le fond double Échap, que le <dialog> natif gère déjà au clavier.
    <dialog
      ref={ref}
      aria-label={props.title}
      onClose={props.onClose}
      onClick={(e) => {
        if (e.target === e.currentTarget) props.onClose();
      }}
      className={`net-glass m-auto w-full rounded-3xl p-0 text-ink backdrop:bg-ink/20 backdrop:backdrop-blur-sm ${props.widthClass ?? "max-w-3xl"}`}
    >
      <div className="flex items-center justify-between border-b border-hair px-4 py-2">
        <h2 className="text-sm font-semibold">{props.title}</h2>
        <button
          type="button"
          aria-label={t("about_close")}
          className="us-focus flex size-8 items-center justify-center rounded-full text-muted hover:bg-fill hover:text-ink"
          onClick={props.onClose}
        >
          <Icon name="close" size={16} />
        </button>
      </div>
      <div className="p-4">{props.children}</div>
    </dialog>
  );
}
