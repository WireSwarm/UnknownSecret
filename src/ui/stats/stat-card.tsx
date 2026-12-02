// Rôle : une carte de statistique (compte par classe, Bcrypt, Compatibilité) : vert actif avec coche, jaune prudence avec triangle, gris neutre ; tailles de `PasswordStats.jsx`.
// Contrainte : la couleur ne porte jamais seule le sens (coche, triangle, texte pour lecteur d'écran) ; les deux cartes interactives sont des boutons.
import type { CSSProperties } from "react";

import type { StatCard as StatCardData } from "@/core";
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

export function StatCard({
  card,
  expanded,
  controls,
  onClick,
  index,
}: {
  card: StatCardData;
  expanded?: boolean;
  controls?: string;
  onClick?: () => void;
  /** Rang d'entrée échelonnée (cartes du haut, 50 ms par rang). */
  index?: number;
}) {
  const t = useT();
  const label = t(card.labelKey);
  const body = (
    <>
      <span className="fid-stat-main">
        <span className="fid-stat-icon">
          <Icon name={ICONS[card.id]} size={14} />
        </span>
        <span className="fid-stat-text">
          <span className="fid-stat-label" title={label}>
            {label}
          </span>
          {card.showCount && <span className="fid-stat-count">{card.count}</span>}
        </span>
      </span>
      <span aria-hidden="true" className="fid-stat-badge">
        {card.status === "active" && <Icon name="check" size={10} strokeWidth={3} />}
        {card.status === "caution" && <Icon name="warn" size={10} strokeWidth={3} />}
      </span>
      {!card.showCount && card.status !== "neutral" && (
        <span className="sr-only">
          {t(card.status === "caution" ? "stat_state_caution" : "stat_state_ok")}
        </span>
      )}
    </>
  );
  const style = index === undefined ? undefined : ({ "--i": index } as CSSProperties);
  if (!card.interactive) {
    return (
      <div
        data-testid={`stat-${card.id}`}
        data-status={card.status}
        className="fid-stat"
        style={style}
      >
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
      className="us-focus fid-stat"
      style={style}
    >
      {body}
    </button>
  );
}
