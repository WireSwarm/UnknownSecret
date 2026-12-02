// Rôle : écran « statistiques et sécurité » : comptes par classe (repliables), cartes Bcrypt et Compatibilité avec leurs panneaux, analyse zxcvbn et bloc « Algorithme ».
// Contrainte : état d'ouverture dans le magasin ; les deux panneaux d'information sont indépendants (comme l'oracle) ; zxcvbn tourne même statistiques fermées, la section n'est que masquée.
import { useState } from "react";

import {
  bcryptState,
  buildStatCards,
  emojiStatsEnabled,
  hasUnicodeCompatRisk,
  loadingTimes,
} from "@/core";
import { useT } from "../i18n";
import { Icon } from "../icons";
import { GlassCard } from "../kit/glass-card";
import { useApp } from "../store";
import { CrackTimesGrid } from "./crack-times";
import { InfoPanel, WarnPanel } from "./info-panels";
import { StatCard } from "./stat-card";
import { useCrackResult } from "./use-crack-result";

/** Fait défiler la page jusqu'à la carte de vérification Unicode une fois dépliée (100 ms, comme l'oracle). */
function scrollToUnicodeCheck() {
  setTimeout(() => {
    const el = document.getElementById("unicode-compatibility-section");
    if (!el) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "center" });
  }, 100);
}

export function StatsPanel({ embedded = false }: { embedded?: boolean } = {}) {
  const t = useT();
  const password = useApp((s) => s.result.password);
  const open = useApp((s) => s.statsOpen);
  const activeSet = useApp((s) => s.activeSet);
  const standardDisabled = useApp((s) => s.config.standardCharsetDisabled);
  const postQuantum = useApp((s) => s.config.isPostQuantum);
  const fixBcrypt = useApp((s) => s.fixBcrypt);
  const setUnicodeCheckOpen = useApp((s) => s.setUnicodeCheckOpen);
  const [bcryptOpen, setBcryptOpen] = useState(false);
  const [compatOpen, setCompatOpen] = useState(false);
  const { result, calculating } = useCrackResult(password);

  const hasRisk = hasUnicodeCompatRisk(activeSet, standardDisabled);
  const cards = buildStatCards(password, {
    enableEmojiStats: emojiStatsEnabled(activeSet),
    hasUnicodeCompat: hasRisk,
  });
  const bcrypt = bcryptState(password);

  // Intégrée à la carte de sortie : même fond que le mot de passe (comme l'origine), sans carte propre.
  const Wrapper = embedded ? "section" : GlassCard;
  return (
    <Wrapper
      aria-labelledby="stats-heading"
      data-testid="stats-panel"
      className={`flex flex-col gap-2 ${embedded ? "pt-3" : ""}`}
    >
      <h2 id="stats-heading" className="sr-only">
        {t("slot_stats")}
      </h2>

      {/* Ligne 1 : comptes par classe, repliables. */}
      <div className="us-collapse" data-open={open || undefined} inert={!open}>
        <div>
          <div data-testid="stats-line1" className="grid grid-cols-2 gap-2 pb-2 sm:grid-cols-5">
            {cards.slice(0, 5).map((c) => (
              <StatCard key={c.id} card={c} />
            ))}
          </div>
        </div>
      </div>

      {/* Ligne 2 : toujours visible. */}
      <div className="grid grid-cols-2 gap-2">
        {cards.slice(5).map((c) => (
          <StatCard
            key={c.id}
            card={c}
            expanded={c.id === "bcrypt" ? bcryptOpen : compatOpen}
            controls={c.id === "bcrypt" ? "bcrypt-info-panel" : "compat-info-panel"}
            onClick={() =>
              c.id === "bcrypt" ? setBcryptOpen(!bcryptOpen) : setCompatOpen(!compatOpen)
            }
          />
        ))}
      </div>

      {bcryptOpen && (
        <InfoPanel
          id="bcrypt-info-panel"
          icon="info"
          title={t("bcrypt_compat_title")}
          text={t("bcrypt_compat_desc")}
          onClose={() => setBcryptOpen(false)}
        />
      )}
      {bcryptOpen && bcrypt.exceeded && (
        <WarnPanel
          id="bcrypt-warning-container"
          title={t("bcrypt_exceeded_title")}
          text={t("bcrypt_exceeded_desc")}
          action={t("set_to_72")}
          actionTestId="bcrypt-fix"
          onAction={() => {
            fixBcrypt();
            setBcryptOpen(false);
          }}
        />
      )}
      {compatOpen && (
        <InfoPanel
          id="compat-info-panel"
          icon="globe"
          title={t("unicode_compat_title")}
          text={t("unicode_compat_desc")}
          onClose={() => setCompatOpen(false)}
        />
      )}
      {compatOpen && hasRisk && (
        <WarnPanel
          id="compat-warning-container"
          title={t("compat_risk_title")}
          text={t("compat_risk_desc")}
          action={t("goto_compat_check")}
          actionTestId="compat-goto"
          onAction={() => {
            setUnicodeCheckOpen(true);
            scrollToUnicodeCheck();
            setCompatOpen(false);
          }}
        />
      )}

      {/* Analyse de sécurité (zxcvbn), repliée avec les statistiques. */}
      <div className="us-collapse" data-open={open || undefined} inert={!open}>
        <div>
          {(result || calculating) && (
            <div
              key={open ? "open" : "closed"}
              id="zxcvbn-stats"
              data-testid="zxcvbn-stats"
              className="mt-4 border-t border-hair pt-4"
            >
              <div className="us-spectacular-1 mb-4 flex items-center gap-2 text-muted">
                <Icon name="activity" size={16} />
                <h3 className="text-sm font-semibold text-ink">{t("security_analysis")}</h3>
              </div>
              <div className="us-spectacular-2">
                <CrackTimesGrid
                  times={result ? result.crack_times_seconds : loadingTimes()}
                  postQuantum={postQuantum}
                  loading={calculating}
                />
              </div>
              <div className="us-spectacular-3 mb-4 flex gap-3 rounded-xl border border-hair bg-fill p-3 text-xs text-muted">
                <span className="mt-0.5 shrink-0 opacity-70">
                  <Icon name="book-open" size={16} />
                </span>
                <div>
                  <strong className="mb-1 block text-ink">{t("algorithm_zxcvbn")}</strong>
                  {t("zxcvbn_desc")}
                  <div className="mt-2 border-t border-hair pt-2 text-2xs italic">
                    {t("zxcvbn_note")}
                  </div>
                </div>
              </div>
              {!calculating && result?.feedback.warning && (
                <div className="us-spectacular-4">
                  <div
                    data-testid="zxcvbn-warning"
                    className="mb-3 rounded-xl border border-danger/25 bg-danger/10 p-3 text-xs text-danger-ink"
                  >
                    <strong className="mb-1 block">{t("warning")}</strong>
                    <span lang="en">{result.feedback.warning}</span>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </Wrapper>
  );
}
