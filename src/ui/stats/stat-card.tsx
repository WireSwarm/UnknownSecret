// Rôle : une carte de statistique (compte par classe, Bcrypt, Compatibilité) : vert actif avec coche, jaune prudence avec triangle, gris neutre.
// Contrainte : la couleur ne porte jamais seule le sens (coche, triangle, texte pour lecteur d'écran) ; les deux cartes interactives sont des boutons.
import type { CardStatus, StatCard as StatCardData } from "@/core";
import { useT } from "../i18n";
import { Icon, type IconName } from "../icons";

const ICONS: Record<StatCardData["id"], IconName> = {
  lowercase: "letter-lower",
  uppercase: "circle-up",
  numbers: "hash",
  emojis: "smile",
  symbols: "zap",
  bcrypt: "shield",
  compatibility: "globe",
};

const SURFACE: Record<CardStatus, string> = {
  active: "border-ok/30 bg-ok/10 text-ok shadow-card",
  caution: "border-caution/30 bg-caution/10 text-caution shadow-card",
  neutral: "border-hair bg-fill text-muted",
};

const ICON_BOX: Record<CardStatus, string> = {
  active: "bg-ok/20",
  caution: "bg-caution/20",
  neutral: "bg-fill",
};

const BADGE: Record<CardStatus, string> = {
  active: "border-ok bg-ok text-surface",
  caution: "border-caution bg-caution text-surface",
  neutral: "border-hair text-transparent",
};

export function StatCard({
  card,
  expanded,
  controls,
  onClick,
  className = "",
}: {
  card: StatCardData;
  expanded?: boolean;
  controls?: string;
  onClick?: () => void;
  className?: string;
}) {
  const t = useT();
  const label = t(card.labelKey);
  const body = (
    <>
      <span className="flex min-w-0 items-center gap-1.5">
        <span
          className={`flex size-6 shrink-0 items-center justify-center rounded-lg ${ICON_BOX[card.status]}`}
        >
          <Icon name={ICONS[card.id]} size={14} />
        </span>
        <span className="flex min-w-0 flex-col text-left">
          <span className="truncate text-2xs font-medium uppercase" title={label}>
            {label}
          </span>
          {card.showCount && (
            <span className="font-mono text-base font-bold leading-none">{card.count}</span>
          )}
        </span>
      </span>
      <span
        aria-hidden="true"
        className={`flex size-5 shrink-0 items-center justify-center rounded-full border ${BADGE[card.status]}`}
      >
        {card.status === "active" && <Icon name="check" size={12} />}
        {card.status === "caution" && <Icon name="warn" size={12} />}
      </span>
      {!card.showCount && card.status !== "neutral" && (
        <span className="sr-only">
          {t(card.status === "caution" ? "stat_state_caution" : "stat_state_ok")}
        </span>
      )}
    </>
  );
  const base = `flex h-full min-w-0 items-center justify-between gap-1.5 rounded-xl border px-2 py-2 transition-colors duration-300 ${SURFACE[card.status]} ${className}`;
  if (!card.interactive) {
    return (
      <div data-testid={`stat-${card.id}`} data-status={card.status} className={base}>
        {body}
      </div>
    );
  }
  return (
    <button
      type="button"
      data-testid={`stat-${card.id}`}
      data-status={card.status}
      aria-expanded={expanded}
      aria-controls={controls}
      onClick={onClick}
      className={`us-focus cursor-pointer ${base}`}
    >
      {body}
    </button>
  );
}
