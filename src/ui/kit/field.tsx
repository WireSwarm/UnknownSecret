// Rôle : champ de saisie du socle (texte, nombre), avec libellé associé et état d'erreur.
// Contrainte : `label` est lié par `htmlFor` (ou `aria-label` si `hideLabel`) ; `invalid` pose `aria-invalid` et la couleur de danger.
import { type InputHTMLAttributes, useId } from "react";

export function Field({
  label,
  hideLabel,
  invalid,
  className = "",
  id,
  ...rest
}: InputHTMLAttributes<HTMLInputElement> & {
  label: string;
  hideLabel?: boolean;
  invalid?: boolean;
}) {
  const auto = useId();
  const inputId = id ?? auto;
  return (
    <span className="flex min-w-0 flex-col gap-1">
      <label htmlFor={inputId} className={hideLabel ? "sr-only" : "text-xs font-medium text-muted"}>
        {label}
      </label>
      <input
        id={inputId}
        aria-invalid={invalid || undefined}
        className={`us-focus h-9 min-w-0 rounded-xl border bg-panel px-3 text-sm text-ink placeholder:text-muted ${invalid ? "border-danger" : "border-line"} ${className}`}
        {...rest}
      />
    </span>
  );
}
