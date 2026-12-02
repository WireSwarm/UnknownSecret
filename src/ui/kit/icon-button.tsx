// Rôle : bouton rond à pictogramme seul (libellé obligatoire pour les lecteurs d'écran et l'infobulle).
// Contrainte : `label` est à la fois `aria-label` et `title` ; `pressed` pour un état bascule.
import type { ButtonHTMLAttributes } from "react";

import { Icon, type IconName } from "../icons";

export function IconButton({
  icon,
  label,
  pressed,
  size = 18,
  className = "",
  type = "button",
  ...rest
}: Omit<ButtonHTMLAttributes<HTMLButtonElement>, "aria-label" | "title"> & {
  icon: IconName;
  label: string;
  pressed?: boolean;
  size?: number;
}) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      aria-pressed={pressed}
      className={`us-focus flex size-8 shrink-0 items-center justify-center rounded-full transition-colors disabled:pointer-events-none disabled:opacity-50 ${pressed ? "bg-accent-soft text-accent" : "text-ink hover:bg-fill"} ${className}`}
      {...rest}
    >
      <Icon name={icon} size={size} />
    </button>
  );
}
