// Rôle : carte de sortie du mot de passe : champ en capsule, boutons, jauge d'entropie, bouton statistiques, bouton Copier (vert « Copié ! » 2 s), scramble pendant le glisser du curseur et statistiques dépliables sur le même fond.
// Contrainte : reproduction de GeneratorPanel.jsx:899-1099 (mêmes tailles et durées) ; la copie passe par `copyText` (repli hors contexte sécurisé) et la 1re copie d'un mot de passe va à l'historique par `recordCopy`.
import { useCallback, useEffect, useRef, useState } from "react";

import { useT } from "../i18n";
import { Icon } from "../icons";
import { copyText } from "../kit/copy";
import { toast } from "../kit/toast";
import { StatsPanel } from "../stats/stats-panel";
import { useApp } from "../store";
import { EntropyMeter } from "./entropy-meter";
import { PasswordField } from "./password-field";
import { useScrambleText } from "./scramble";

/** Durée du « Copié ! » vert, en ms (GeneratorPanel.jsx:484). */
const COPIED_MS = 2000;

export function OutputCard() {
  const t = useT();
  const password = useApp((s) => s.result.password);
  const statsOpen = useApp((s) => s.statsOpen);
  const toggleStats = useApp((s) => s.toggleStats);
  const generate = useApp((s) => s.generate);
  const copyRequests = useApp((s) => s.copyRequests);
  const drag = useApp((s) => s.sliderDrag);
  const [visible, setVisible] = useState(false);
  const [inspecting, setInspecting] = useState(false);
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const scrambleText = useScrambleText(drag.active, drag.length, visible);

  const copy = useCallback(async () => {
    const { result, recordCopy } = useApp.getState();
    if (!result.password) return;
    const ok = await copyText(result.password);
    // L'historique ne dépend pas du presse-papiers (constat de l'origine : copie cassée hors contexte sécurisé).
    recordCopy(result.password, result.entropy);
    if (!ok) {
      toast(t("copy_failed"), { tone: "error" });
      return;
    }
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  }, [t]);

  // Raccourci « c » et palette : un incrément de `copyRequests` = une copie (pas au montage).
  const seen = useRef(copyRequests);
  useEffect(() => {
    if (copyRequests === seen.current) return;
    seen.current = copyRequests;
    void copy();
  }, [copyRequests, copy]);
  useEffect(() => () => clearTimeout(timer.current), []);

  // Un nouveau mot de passe n'a pas encore été copié : le bouton revient à « Copier ».
  // biome-ignore lint/correctness/useExhaustiveDependencies: `password` est le déclencheur voulu.
  useEffect(() => {
    clearTimeout(timer.current);
    setCopied(false);
  }, [password]);

  return (
    <section
      id="password-output-card"
      data-testid="output-card"
      data-us-card=""
      className="net-glass us-card flex flex-col gap-4 rounded-3xl border border-hair p-6 leading-[normal]"
    >
      <h2 className="sr-only">{t("slot_output")}</h2>
      <div className="flex w-full flex-col items-center" id="output-section">
        <div className="relative w-full" id="password-input-area">
          <PasswordField
            password={password}
            scramble={{ active: drag.active, length: drag.length, text: scrambleText }}
            visible={visible}
            inspecting={inspecting}
            onCopy={() => void copy()}
            onToggleVisible={() => setVisible((v) => !v)}
            onToggleInspect={() => {
              // La loupe force l'affichage en entrant ; en sortant, l'affichage reste comme il est.
              if (!inspecting) setVisible(true);
              setInspecting((v) => !v);
            }}
            onRegenerate={() => void generate()}
          />
        </div>
      </div>

      <div className="flex flex-col gap-4" id="meter-action-row">
        <div className="mt-4 flex w-full gap-2">
          <button
            type="button"
            data-testid="toggle-stats"
            className="us-btn us-btn-ghost us-focus"
            data-open={statsOpen || undefined}
            aria-pressed={statsOpen}
            aria-label={t("toggle_statistics")}
            title={t("toggle_statistics")}
            onClick={toggleStats}
          >
            <span className={statsOpen ? "text-accent" : ""}>
              <Icon name="stats" size={20} />
            </span>
          </button>
          <button
            type="button"
            id="main-copy-btn"
            data-testid="copy-button"
            data-copied={copied || undefined}
            className={`us-btn us-focus flex-1 ${copied ? "us-btn-ghost" : "us-btn-primary"}`}
            onClick={() => void copy()}
          >
            <Icon name={copied ? "check" : "copy"} size={20} />
            {copied ? t("copied") : t("copy_password")}
          </button>
        </div>
        <div className="flex flex-col justify-between gap-4">
          <EntropyMeter />
        </div>
      </div>

      <StatsPanel embedded />
    </section>
  );
}
