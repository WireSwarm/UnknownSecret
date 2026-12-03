// Rôle : boutons en capsule (primaire, doux, discret, danger, ok) et capsules d'étiquette ou de bascule du socle.
// Contrainte : couleurs par tokens ; anneau de focus visible au clavier ; un bouton icône seul passe par `IconButton`.
import type { ButtonHTMLAttributes, ReactNode } from "react";

import { Icon, type IconName } from "../icons";

export type ButtonVariant = "primary" | "soft" | "ghost" | "danger" | "ok";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "bg-accent text-accent-ink hover:opacity-90",
  soft: "bg-fill text-ink hover:bg-fill-strong",
  ghost: "text-ink hover:bg-fill",
  danger: "bg-danger text-accent-ink hover:opacity-90",
  ok: "bg-ok/15 text-ok hover:bg-ok/25",
};

export function Button({
  variant = "soft",
  icon,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: ButtonVariant; icon?: IconName }) {
  return (
    <button
      type={type}
      className={`us-focus inline-flex h-9 shrink-0 items-center justify-center gap-2 rounded-full px-4 text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 ${VARIANT[variant]} ${className}`}
      {...rest}
    >
      {icon && <Icon name={icon} size={16} />}
      {children}
    </button>
  );
}

export type CapsuleTone = "neutral" | "strong" | "accent" | "onAccent" | "ok" | "warn" | "danger";

const TONE: Record<CapsuleTone, string> = {
  neutral: "bg-fill text-muted",
  strong: "bg-fill-strong text-ink",
  /** Sur un fond d'accent (onglet actif). */
  onAccent: "bg-glyph/25 text-accent-ink",
  accent: "bg-accent-soft text-accent",
  ok: "bg-ok/15 text-ok",
  warn: "bg-warn/15 text-warn",
  danger: "bg-danger/15 text-danger-ink",
};

/** Étiquette en capsule (pastille de compte, état). */
export function Capsule({
  tone = "neutral",
  className = "",
  children,
}: {
  tone?: CapsuleTone;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex min-w-5 items-center justify-center rounded-full px-2 text-2xs font-semibold leading-5 ${TONE[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

/** Capsule qui se bascule (`aria-pressed`) : filtre, choix dans un groupe. */
export function ToggleCapsule({
  pressed,
  className = "",
  children,
  type = "button",
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { pressed: boolean }) {
  return (
    <button
      type={type}
      aria-pressed={pressed}
      className={`us-focus inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-xs font-medium transition-colors ${pressed ? "bg-accent text-accent-ink" : "bg-fill text-ink hover:bg-fill-strong"} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}
