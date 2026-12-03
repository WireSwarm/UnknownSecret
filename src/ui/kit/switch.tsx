// Rôle : interrupteur (role="switch") accessible au clavier, avec libellé visible ou `aria-label`.
// Contrainte : un `<button>` natif (Espace et Entrée basculent) ; couleurs par tokens.
import type { ReactNode } from "react";

export function Switch({
  checked,
  onChange,
  label,
  children,
  disabled,
  className = "",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  /** Libellé pour les lecteurs d'écran quand aucun texte visible n'est donné. */
  label?: string;
  children?: ReactNode;
  disabled?: boolean;
  className?: string;
}) {
  return (
    <span className={`inline-flex items-center gap-3 ${className}`}>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={children ? undefined : label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={`us-focus relative h-6 w-10 shrink-0 rounded-full transition-colors disabled:opacity-50 ${checked ? "bg-accent" : "bg-fill-strong"}`}
      >
        <span
          className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-glyph shadow-card transition-transform ${checked ? "translate-x-4" : ""}`}
        />
      </button>
      {children && <span className="text-sm">{children}</span>}
    </span>
  );
}
