// Rôle : jauge d'entropie : libellé du palier dans sa couleur, taille UTF-8 éditable, combinaisons, entropie en bits, piste et remplissage au débordement volontaire, barre à rayures or du Démon Absolu.
// Contrainte : géométrie, paliers et formats viennent de `src/core/entropy.ts` ; reproduction de EntropyMeter.jsx, seules les couleurs passent par les tokens.
import { useState } from "react";

import {
  BAR_LABEL_OFFSET_PX,
  barWidthCss,
  formatCombinations,
  setByteTarget,
  strengthTier,
  utf8Size,
} from "@/core";
import { useT } from "../i18n";
import { Icon } from "../icons";
import { useApp } from "../store";

/** Couleur du palier (token), la même pour le libellé et le remplissage. */
function tierColor(tier: string): string {
  return `var(--color-tier-${tier === "absolute_demon" ? "demon" : tier.replace("_", "-")})`;
}

export function EntropyMeter() {
  const t = useT();
  const password = useApp((s) => s.result.password);
  const entropy = useApp((s) => s.result.entropy);
  const combinations = useApp((s) => s.result.combinations);
  const postQuantum = useApp((s) => s.config.isPostQuantum);
  const config = useApp((s) => s.config);
  const setConfig = useApp((s) => s.setConfig);
  const [editing, setEditing] = useState(false);

  const strength = strengthTier(entropy, postQuantum);
  const demon = strength.halo === "demon";
  const color = tierColor(strength.tier);
  const bytes = password ? utf8Size(password) : 0;
  const combos = formatCombinations(combinations);

  const boxShadow = demon
    ? "var(--shadow-bar-demon)"
    : strength.halo === "glow"
      ? `0 0 12px ${color}`
      : "none";

  return (
    <div className="mt-4 w-full" id="entropy-meter" data-testid="entropy-meter">
      <div className="relative flex min-h-(--size-meter-min-h) items-center gap-6">
        <div className="flex min-w-(--size-meter-info) shrink-0 flex-col" id="entropy-meter-info">
          <span
            key={strength.tier}
            id="entropy-meter-strength"
            data-testid="meter-strength"
            data-tier={strength.tier}
            className={`text-meter-strength tracking-widest transition-all ${demon ? "font-black" : "font-bold"}`}
            style={{ color, textShadow: demon ? "var(--text-shadow-demon)" : "none" }}
          >
            {t(`strength_${strength.tier}`)}
          </span>
          <div
            id="entropy-meter-details"
            className="flex min-w-(--size-meter-info) flex-col font-secret text-2xs text-muted opacity-80"
          >
            <div className="flex items-center justify-between" title={t("tip_size_utf8")}>
              <span>{t("size_utf8")}</span>
              {editing ? (
                <input
                  // biome-ignore lint/a11y/noAutofocus: la saisie vient d'être demandée par le clic, comme à l'origine.
                  autoFocus
                  type="number"
                  data-testid="meter-bytes-input"
                  aria-label={t("size_utf8")}
                  defaultValue={bytes}
                  className="us-ghost-input"
                  onFocus={(e) => e.target.select()}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") e.currentTarget.blur();
                  }}
                  onBlur={(e) => {
                    setEditing(false);
                    setConfig(setByteTarget(config, e.target.value));
                  }}
                />
              ) : (
                <button
                  type="button"
                  data-testid="meter-bytes"
                  className="us-focus flex cursor-pointer items-center gap-1 font-secret transition-colors hover:text-accent"
                  onClick={() => setEditing(true)}
                >
                  {bytes} {t("bytes_unit")}
                  <Icon name="pencil" size={8} />
                </button>
              )}
            </div>
            {combinations !== undefined && combos && (
              <div className="flex items-center justify-between" title={t("tip_combinations")}>
                <span>{t("comb")}</span>
                <span data-testid="meter-combinations">{combos}</span>
              </div>
            )}
            <div className="flex items-center justify-between" title={t("tip_entropy")}>
              <span>{t("entropy_label")}</span>
              <span data-testid="meter-entropy">
                {strength.displayBits} {t("bits_unit")}{" "}
                {postQuantum && (
                  <span className="text-warn" title={t("tip_post_quantum")}>
                    (PQ)
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>

        <span
          id="entropy-meter-label"
          className="absolute top-(--size-meter-label-top) text-meter-label font-semibold tracking-label text-muted uppercase opacity-50"
          style={{ left: BAR_LABEL_OFFSET_PX }}
        >
          {t("security_strength")}
        </span>

        <div
          id="entropy-meter-bar-track"
          className="absolute h-1 rounded-full bg-meter-track transition-opacity"
          style={{
            width: `calc(50% - ${BAR_LABEL_OFFSET_PX}px)`,
            opacity: strength.trackDimmed ? 0.3 : 1,
            left: BAR_LABEL_OFFSET_PX,
            top: "50%",
            transform: "translateY(-50%)",
          }}
        />
        <div
          id="entropy-meter-bar-fill"
          data-testid="meter-fill"
          className="absolute z-10 h-1 overflow-hidden rounded-full transition-all duration-500"
          style={{
            width: barWidthCss(strength.bar),
            backgroundColor: color,
            boxShadow,
            left: BAR_LABEL_OFFSET_PX,
            top: "50%",
            transform: "translateY(-50%)",
          }}
        >
          {demon && <div id="entropy-meter-helix" data-testid="meter-helix" className="us-helix" />}
        </div>
      </div>
    </div>
  );
}
