// Rôle : carte « Vérification de compatibilité Unicode » : avertissement de blocage de compte, trois étapes (mot de passe Unicode, rappel, variantes refusées) et conclusion.
// Contrainte : repliée par défaut (état dans le magasin, ouverte aussi par « Aller à la vérification ») ; le mot de passe de test vient de `newCheckSample(cryptoRandomInt)` (C2) ; copie par `copyText` du kit.
import { type ReactNode, useEffect, useRef, useState } from "react";

import { type CheckSample, checkFields, cryptoRandomInt, newCheckSample } from "@/core";
import { type TFunction, useT } from "../i18n";
import { Icon } from "../icons";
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
}: {
  value: string;
  copied: boolean;
  onCopy: () => void;
  testId: string;
  size?: number;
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
      className={`us-focus flex shrink-0 items-center justify-center rounded-full p-1.5 transition-colors ${copied ? "text-ok" : "text-muted hover:bg-fill hover:text-ink"}`}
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
    <li data-testid={`unicode-step-${number}`} className="flex gap-4">
      <div className="flex w-8 shrink-0 flex-col items-center">
        <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-accent/35 bg-accent-soft text-xs font-bold text-accent">
          {number}
        </span>
        {!last && <span className="mt-1.5 min-h-4 w-px flex-1 bg-hair" />}
      </div>
      <div className={`min-w-0 flex-1 ${last ? "" : "pb-7"}`}>
        <h4 className="mb-1 text-sm font-bold">{title}</h4>
        <p className="mb-3 text-xs leading-normal text-muted">{desc}</p>
        {children}
      </div>
    </li>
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
    <div data-testid={id} className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 px-1">
        <label
          htmlFor={`${id}-input`}
          className="text-2xs font-medium uppercase tracking-wider text-muted"
        >
          {t(field.labelKey)}
        </label>
        <span
          data-testid={`${id}-status`}
          data-status={field.status}
          className={`text-2xs font-bold ${field.status === "valid" ? "text-ok" : "text-danger-ink"}`}
        >
          {t(field.statusKey)}
        </span>
      </div>
      <div className="flex items-center gap-1 rounded-xl border border-hair bg-fill px-3 py-1.5">
        <input
          id={`${id}-input`}
          data-testid={`${id}-input`}
          readOnly
          type="text"
          value={field.value}
          autoComplete="off"
          spellCheck={false}
          className="us-focus min-w-0 flex-1 bg-transparent py-1 text-center font-secret text-sm tracking-wider text-ink"
        />
        {onRegen && (
          <button
            type="button"
            data-testid="unicode-regen"
            aria-label={t("regenerate")}
            title={t("regenerate")}
            onClick={onRegen}
            className="us-focus flex shrink-0 items-center justify-center rounded-full p-1.5 text-accent transition-colors hover:bg-accent-soft"
          >
            <Icon name="dice" size={18} />
          </button>
        )}
        <CopyButton value={field.value} copied={copied} onCopy={onCopy} testId={`${id}-copy`} />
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
        className="overflow-hidden p-0"
      >
        <h3 id="unicode-check-title" className="m-0">
          <button
            type="button"
            data-testid="unicode-toggle"
            aria-expanded={open}
            aria-controls="unicode-checker-body"
            onClick={() => setOpen(!open)}
            className="us-focus flex w-full items-center justify-between gap-3 rounded-3xl p-4 text-left transition-colors hover:bg-fill"
          >
            <span className="flex min-w-0 items-center gap-3">
              <span className="rounded-lg bg-fill p-2 text-accent">
                <Icon name="clipboard-check" size={20} />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-bold">{t("unicode_check_title")}</span>
                <span className="block text-xs font-normal text-muted">
                  {t("unicode_check_sub")}
                </span>
              </span>
            </span>
            <span
              className={`shrink-0 text-muted transition-transform duration-300 ${open ? "rotate-180" : ""}`}
            >
              <Icon name="chevron-down" size={20} />
            </span>
          </button>
        </h3>

        {open && (
          <div
            id="unicode-checker-body"
            data-testid="unicode-body"
            className="us-enter flex flex-col gap-6 px-5 pb-8 pt-4 sm:px-8"
          >
            <div
              data-testid="unicode-warning"
              className="flex gap-3 rounded-xl border border-caution/20 bg-caution/10 p-5"
            >
              <span className="shrink-0 text-caution">
                <Icon name="warn" size={20} />
              </span>
              <div className="flex flex-col gap-1">
                <h4 className="text-xs font-bold uppercase tracking-wider text-caution">
                  {t("lockout_warning_title")}
                </h4>
                <p className="text-xs leading-relaxed text-ink">{t("lockout_warning_desc")}</p>
              </div>
            </div>

            <ol className="m-0 flex list-none flex-col p-0">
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
                  className="flex items-center gap-3 rounded-xl border border-hair bg-fill px-3.5 py-2"
                >
                  <span className="min-w-0 flex-1 truncate font-secret text-xs tracking-wide text-muted">
                    {unicode.value}
                  </span>
                  <CopyButton
                    value={unicode.value}
                    copied={copied === "step2"}
                    onCopy={() => copy("step2", unicode.value)}
                    testId="unicode-step2-copy"
                    size={16}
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
            </ol>

            <div
              data-testid="unicode-conclusion"
              className="flex items-center gap-3 rounded-xl border border-ok/20 bg-ok/10 px-5 py-3.5"
            >
              <span className="shrink-0 text-ok">
                <Icon name="check" size={18} />
              </span>
              <p className="text-xs leading-relaxed text-ok">{t("compat_confirmed")}</p>
            </div>
          </div>
        )}
      </GlassCard>
    </div>
  );
}
