// Rôle : carte « Vérification de compatibilité Unicode » : avertissement de blocage de compte, trois étapes (mot de passe Unicode, rappel, variantes refusées) et conclusion.
// Contrainte : repliée par défaut (état dans le magasin, ouverte aussi par « Aller à la vérification ») ; le mot de passe de test vient de `newCheckSample(cryptoRandomInt)` (C2) ; copie par `copyText` du kit.
import { type ReactNode, useEffect, useRef, useState } from "react";

import { type CheckSample, checkFields, cryptoRandomInt, newCheckSample } from "@/core";
import { type TFunction, useT } from "../i18n";
import { DiceIcon, Icon } from "../icons";
import { copyText } from "../kit/copy";
import { GlassCard } from "../kit/glass-card";
import { toast } from "../kit/toast";
import { useApp } from "../store";

const COPIED_MS = 2000;

function CopyButton({
  value,
  copied,
  onCopy,
  testId,
  size = 18,
  small = false,
}: {
  value: string;
  copied: boolean;
  onCopy: () => void;
  testId: string;
  size?: number;
  small?: boolean;
}) {
  const t = useT();
  return (
    <button
      type="button"
      data-testid={testId}
      data-copied={copied || undefined}
      aria-label={copied ? t("copied") : t("copy")}
      title={t("copy")}
      disabled={!value}
      onClick={onCopy}
      className={`us-icon-btn us-focus ${small ? "fid-uc-copy-sm" : "fid-uc-copy"}`}
    >
      <Icon name={copied ? "check" : "copy"} size={size} />
    </button>
  );
}

function Step({
  number,
  title,
  desc,
  last,
  children,
}: {
  number: number;
  title: string;
  desc: string;
  last?: boolean;
  children: ReactNode;
}) {
  return (
    <div
      data-testid={`unicode-step-${number}`}
      id={`unicode-checker-step-${number}`}
      className="fid-uc-step"
    >
      <div className="fid-uc-rail">
        <div className="fid-uc-num">{number}</div>
        {!last && <div className="fid-uc-line" />}
      </div>
      <div className="fid-uc-step-body" data-last={last || undefined}>
        <h4>{title}</h4>
        <p>{desc}</p>
        {children}
      </div>
    </div>
  );
}

function CheckerField({
  field,
  t,
  copied,
  onCopy,
  onRegen,
}: {
  field: ReturnType<typeof checkFields>[number];
  t: TFunction;
  copied: boolean;
  onCopy: () => void;
  onRegen?: () => void;
}) {
  const id = `unicode-field-${field.index}`;
  return (
    <div data-testid={id} id={`unicode-checker-field-${field.index}`} className="fid-uc-field">
      <div className="fid-uc-field-head">
        <label htmlFor={`${id}-input`} className="fid-uc-label">
          {t(field.labelKey)}
        </label>
        <span data-testid={`${id}-status`} data-status={field.status} className="fid-uc-status">
          {t(field.statusKey)}
        </span>
      </div>
      <div className="flex flex-col gap-2">
        <div className="fid-uc-input-wrap">
          <input
            id={`${id}-input`}
            data-testid={`${id}-input`}
            readOnly
            type="text"
            value={field.value}
            autoComplete="off"
            spellCheck={false}
            data-control={onRegen ? "" : undefined}
            className="us-focus fid-uc-input"
          />
          <div className="fid-uc-right">
            <div className="flex items-center gap-2">
              {onRegen && (
                <button
                  type="button"
                  data-testid="unicode-regen"
                  id="unicode-checker-regen-btn"
                  aria-label={t("regenerate")}
                  title={t("regenerate")}
                  onClick={onRegen}
                  data-tone="primary"
                  className="us-icon-btn us-focus fid-uc-copy"
                >
                  <DiceIcon size={18} />
                </button>
              )}
              <CopyButton
                value={field.value}
                copied={copied}
                onCopy={onCopy}
                testId={`${id}-copy`}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function UnicodeCheckCard() {
  const t = useT();
  const open = useApp((s) => s.unicodeCheckOpen);
  const setOpen = useApp((s) => s.setUnicodeCheckOpen);
  const [sample, setSample] = useState<CheckSample>(() => newCheckSample(cryptoRandomInt));
  const [copied, setCopied] = useState<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const [unicode, replacement, noSuffix] = checkFields(sample);

  const copy = async (key: string, value: string) => {
    if (!value) return;
    if (!(await copyText(value))) {
      toast(t("copy_failed"), { tone: "error" });
      return;
    }
    setCopied(key);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(null), COPIED_MS);
  };

  return (
    <div id="unicode-compatibility-section">
      <GlassCard
        id="unicode-checker-card"
        aria-labelledby="unicode-check-title"
        className="overflow-hidden p-0 leading-[normal] select-none"
      >
        {/* Toute la bande se clique (comme à l'origine) ; le chevron est le bouton atteignable au clavier. */}
        {/* biome-ignore lint/a11y/useKeyWithClickEvents: la touche Entrée ou Espace passe par le bouton chevron, dont le clic remonte ici. */}
        {/* biome-ignore lint/a11y/noStaticElementInteractions: voir ci-dessus. */}
        <div id="unicode-checker-header" className="fid-uc-header" onClick={() => setOpen(!open)}>
          <div className="flex items-center gap-3">
            <div className="fid-uc-icon">
              <Icon name="clipboard-check" size={20} />
            </div>
            <div>
              <h3 id="unicode-check-title">{t("unicode_check_title")}</h3>
              <p className="fid-uc-sub">{t("unicode_check_sub")}</p>
            </div>
          </div>
          <button
            type="button"
            data-testid="unicode-toggle"
            aria-expanded={open}
            aria-controls="unicode-checker-body"
            aria-labelledby="unicode-check-title"
            className="us-focus fid-uc-chevron"
            data-open={open || undefined}
          >
            <Icon name="chevron-down" size={20} />
          </button>
        </div>

        {open && (
          <div id="unicode-checker-body" data-testid="unicode-body" className="fid-uc-body">
            <div
              data-testid="unicode-warning"
              id="unicode-checker-warning"
              className="fid-uc-warning"
            >
              <div className="flex gap-3">
                <Icon name="warn" size={20} className="fid-uc-warning-icon" />
                <div className="flex flex-col gap-1">
                  <h4>{t("lockout_warning_title")}</h4>
                  <p>{t("lockout_warning_desc")}</p>
                </div>
              </div>
            </div>

            <div id="unicode-checker-steps">
              <Step number={1} title={t("step1_title")} desc={t("step1_desc")}>
                <CheckerField
                  field={unicode}
                  t={t}
                  copied={copied === "1"}
                  onCopy={() => copy("1", unicode.value)}
                  onRegen={() => setSample(newCheckSample(cryptoRandomInt))}
                />
              </Step>
              <Step number={2} title={t("step2_title")} desc={t("step2_desc")}>
                <div
                  data-testid="unicode-step2-reminder"
                  id="unicode-checker-step2-reminder"
                  className="fid-uc-reminder"
                >
                  <span>{unicode.value}</span>
                  <CopyButton
                    value={unicode.value}
                    copied={copied === "step2"}
                    onCopy={() => copy("step2", unicode.value)}
                    testId="unicode-step2-copy"
                    size={16}
                    small
                  />
                </div>
              </Step>
              <Step number={3} title={t("step3_title")} desc={t("step3_desc")} last>
                <div className="flex flex-col gap-4">
                  <CheckerField
                    field={replacement}
                    t={t}
                    copied={copied === "2"}
                    onCopy={() => copy("2", replacement.value)}
                  />
                  <CheckerField
                    field={noSuffix}
                    t={t}
                    copied={copied === "3"}
                    onCopy={() => copy("3", noSuffix.value)}
                  />
                </div>
              </Step>
            </div>

            <div
              data-testid="unicode-conclusion"
              id="unicode-checker-conclusion"
              className="fid-uc-conclusion"
            >
              <span className="fid-uc-conclusion-icon">✅</span>
              <p>{t("compat_confirmed")}</p>
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
