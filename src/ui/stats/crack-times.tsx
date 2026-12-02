// Rôle : les quatre temps de cassage zxcvbn (libellé, cadence, aide, durée), avec texte brouillé animé pendant le calcul et mention « (PQ: √Time) » en post-quantique.
// Contrainte : durées par `formatDuration` du cœur ; le texte brouillé (10 à 14 caractères) est cosmétique (`Math.random`), il masque la valeur tant que le calcul dure.
import { useEffect, useState } from "react";

import { CRACK_SCENARIOS, type CrackTimes, formatDuration, scrambleLength } from "@/core";
import { useT } from "../i18n";
import { HelpPopover } from "../kit/help-popover";

const SCRAMBLE_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*";

/** Mention de la racine carrée, identique dans les deux langues (texte codé en dur à l'origine). */
const PQ_MENTION = "(PQ: √Time)";

function randomText(length: number): string {
  let out = "";
  for (let i = 0; i < length; i++) {
    out += SCRAMBLE_CHARS[Math.floor(Math.random() * SCRAMBLE_CHARS.length)];
  }
  return out;
}

/** Texte brouillé renouvelé à chaque image (quatre fois par seconde si le système demande moins de mouvement). */
export function ScrambleText({ length }: { length: number }) {
  const [text, setText] = useState(() => randomText(length));
  useEffect(() => {
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const update = () => {
      setText(randomText(length));
      if (calm) timer = setTimeout(update, 250);
      else frame = requestAnimationFrame(update);
    };
    update();
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(timer);
    };
  }, [length]);
  return (
    <span data-testid="scramble" className="font-mono opacity-70">
      {text}
    </span>
  );
}

export function CrackTimesGrid({
  times,
  postQuantum,
  loading,
}: {
  times: CrackTimes;
  postQuantum: boolean;
  loading: boolean;
}) {
  const t = useT();
  const [scrambleLen] = useState(() => scrambleLength(Math.random));
  return (
    <div className="mb-4 grid grid-cols-2 gap-3" data-testid="crack-times">
      {CRACK_SCENARIOS.map((s) => {
        const d = formatDuration(times[s.timesKey], postQuantum);
        return (
          <div
            key={s.id}
            data-testid={`crack-${s.id}`}
            className="flex flex-col rounded-xl bg-fill p-2"
          >
            <span className="mb-1 flex items-center text-2xs text-muted">
              {t(s.labelKey as never)}
              <span className="ml-1 opacity-70">({s.rate})</span>
              <HelpPopover title={t(s.labelKey as never)}>{t(s.tooltipKey as never)}</HelpPopover>
            </span>
            <span
              data-testid={`crack-${s.id}-value`}
              className="min-h-5 text-sm font-semibold text-ink"
            >
              {loading ? <ScrambleText length={scrambleLen} /> : t(d.key, d.n)}
            </span>
            {postQuantum && <span className="mt-0.5 text-2xs text-info">{PQ_MENTION}</span>}
          </div>
        );
      })}
    </div>
  );
}
