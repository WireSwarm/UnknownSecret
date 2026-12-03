// Rôle : curseur (`<input type="range">`) qui signale la valeur en direct (`onChange`) et la valeur validée au relâchement (`onCommit`).
// Contrainte : au clavier, `onCommit` part au relâchement de la touche (parité P30 et défaut Q7) ; couleur d'accent du socle.
import type { KeyboardEvent } from "react";

const COMMIT_KEYS = new Set([
  "ArrowLeft",
  "ArrowRight",
  "ArrowUp",
  "ArrowDown",
  "Home",
  "End",
  "PageUp",
  "PageDown",
]);

export function Slider({
  value,
  min,
  max,
  step = 1,
  onChange,
  onCommit,
  label,
  className = "",
}: {
  value: number;
  min: number;
  max: number;
  step?: number;
  onChange: (value: number) => void;
  onCommit?: (value: number) => void;
  label: string;
  className?: string;
}) {
  const commit = (el: HTMLInputElement) => onCommit?.(Number(el.value));
  return (
    <input
      type="range"
      aria-label={label}
      min={min}
      max={max}
      step={step}
      value={value}
      className={`us-focus h-5 w-full cursor-pointer accent-accent ${className}`}
      onChange={(e) => onChange(Number(e.currentTarget.value))}
      onPointerUp={(e) => commit(e.currentTarget)}
      onKeyUp={(e: KeyboardEvent<HTMLInputElement>) => {
        if (COMMIT_KEYS.has(e.key)) commit(e.currentTarget);
      }}
    />
  );
}
