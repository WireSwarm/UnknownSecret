// Rôle : écran « statistiques et sécurité » : comptes par classe (repliables), cartes Bcrypt et Compatibilité avec leurs panneaux, analyse zxcvbn et bloc « Algorithme ».
// Contrainte : état d'ouverture dans le magasin ; les deux panneaux d'information sont indépendants (comme l'oracle) ; zxcvbn tourne même statistiques fermées, la section n'est que masquée.
import { type CSSProperties, useState } from "react";

import {
  bcryptState,
  buildStatCards,
  emojiStatsEnabled,
  hasUnicodeCompatRisk,
  loadingTimes,
} from "@/core";
import { useT } from "../i18n";
import { Icon } from "../icons";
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

export function StatsPanel() {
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

  return (
    <div
      id="password-stats-outer"
      data-testid="stats-panel"
      className="fid-stats"
      data-open={open || undefined}
    >
      <h2 id="stats-heading" className="sr-only">
        {t("slot_stats")}
      </h2>

      <div id="password-stats-row" className="fid-stats-row">
        {/* Ligne 1 : comptes par classe, repliables. */}
        <div
          id="password-stats-row-line1"
          data-testid="stats-line1"
          className="fid-stats-line1"
          inert={!open}
        >
          {cards.slice(0, 5).map((c, i) => (
            <div key={c.id} className="min-w-0">
              <StatCard card={c} index={i} />
            </div>
          ))}
        </div>

        {/* Ligne 2 : toujours visible. */}
        <div id="password-stats-row-line2" className="fid-stats-line2">
          {cards.slice(5).map((c) => (
            <div key={c.id} className="min-w-0">
              <StatCard
                card={c}
                expanded={c.id === "bcrypt" ? bcryptOpen : compatOpen}
                controls={c.id === "bcrypt" ? "bcrypt-info-panel" : "compat-info-panel"}
                onClick={() =>
                  c.id === "bcrypt" ? setBcryptOpen(!bcryptOpen) : setCompatOpen(!compatOpen)
                }
              />
            </div>
          ))}
        </div>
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
      <div id="password-stats-container" className="fid-zx" inert={!open}>
        <div>
          {(result || calculating) && (
            <div id="zxcvbn-stats" data-testid="zxcvbn-stats" className="fid-zx-body">
              <div className="fid-slide fid-zx-head" style={{ "--d": "350ms" } as CSSProperties}>
                <Icon name="activity" size={16} />
                <h3>{t("security_analysis")}</h3>
              </div>
              <div className="fid-slide" style={{ "--d": "450ms" } as CSSProperties}>
                <CrackTimesGrid
                  times={result ? result.crack_times_seconds : loadingTimes()}
                  postQuantum={postQuantum}
                  loading={calculating}
                />
              </div>
              <div className="fid-slide fid-algo" style={{ "--d": "550ms" } as CSSProperties}>
                <Icon name="book-open" size={16} className="fid-algo-icon" />
                <div>
                  <strong>{t("algorithm_zxcvbn")}</strong>
                  {t("zxcvbn_desc")}
                  <div className="fid-algo-note">{t("zxcvbn_note")}</div>
                </div>
              </div>
              {!calculating && result && (
                <div className="fid-slide" style={{ "--d": "650ms" } as CSSProperties}>
                  {result.feedback.warning && (
                    <div
                      id="zxcvbn-warning"
                      data-testid="zxcvbn-warning"
                      className="fid-zx-warning"
                    >
                      <strong>{t("warning")}</strong>
                      <span lang="en">{result.feedback.warning}</span>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
