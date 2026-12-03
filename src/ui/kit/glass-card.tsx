// Rôle : carte en verre du socle (panneau flottant translucide) ; l'état « survolé de force » est posé par le popover d'aide ouvert.
// Contrainte : `data-us-card` sert de repère à `CfgHelp` (`data-force-hover` allume le survol tant que l'aide est ouverte).
import type { ElementType, HTMLAttributes } from "react";

export function GlassCard({
  as: Tag = "section",
  className = "",
  ...rest
}: HTMLAttributes<HTMLElement> & { as?: ElementType }) {
  return (
    <Tag
      data-us-card=""
      className={`net-glass us-card rounded-3xl border border-hair ${className}`}
      {...rest}
    />
  );
}
