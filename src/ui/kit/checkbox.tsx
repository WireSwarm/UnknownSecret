// Rôle : case à cocher accessible au clavier : un vrai `<input type="checkbox">` (masqué à l'œil, atteignable et annoncé) habillé d'une case maison.
// Contrainte : `dimmed` pour l'état « inclus par un jeu plus grand » (estompé, toujours cliquable comme à l'origine) ; anneau de focus sur la case.
import type { ReactNode } from "react";

import { Icon } from "../icons";

export function Checkbox({
  checked,
  onChange,
  children,
  disabled,
  dimmed,
  title,
  className = "",
}: {
  checked: boolean;
  onChange: (next: boolean) => void;
  children: ReactNode;
  disabled?: boolean;
  dimmed?: boolean;
  title?: string;
  className?: string;
}) {
  return (
    <label
      title={title}
      className={`group flex cursor-pointer items-center gap-2 rounded-xl bg-fill px-2.5 py-2 text-xs font-semibold select-none hover:bg-fill-strong ${disabled ? "pointer-events-none opacity-50" : ""} ${dimmed ? "opacity-60" : ""} ${className}`}
    >
      <input
        type="checkbox"
        className="peer sr-only"
        checked={checked}
        disabled={disabled}
        onChange={(e) => onChange(e.currentTarget.checked)}
      />
      <span
        aria-hidden="true"
        className={`flex size-4 shrink-0 items-center justify-center rounded-md border-2 text-accent-ink peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-accent ${checked ? "border-accent bg-accent" : "border-line bg-panel"}`}
      >
        {checked && <Icon name="check" size={12} />}
      </span>
      <span className="min-w-0 flex-1">{children}</span>
    </label>
  );
}
