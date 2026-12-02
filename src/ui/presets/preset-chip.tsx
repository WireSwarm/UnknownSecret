// Rôle : pastille de préréglage (défaut ou utilisateur) : agrandie au survol, active = barre gauche lumineuse et zoom 1.05 ; sur un préréglage utilisateur, suppression par la surcouche Shift OU par un petit bouton accessible au clavier et au tactile.
// Contrainte : le clic applique le préréglage (jamais quand Shift est tenu sur un préréglage utilisateur, comme l'origine) ; couleurs par tokens.
import { Icon } from "../icons";

export function PresetChip(props: {
  name: string;
  active: boolean;
  onApply: () => void;
  /** Absent pour un préréglage par défaut (non supprimable). */
  onDelete?: () => void;
  /** Libellé accessible de la suppression (titre + nom). */
  deleteLabel?: string;
  shift?: boolean;
  testId?: string;
}) {
  const { name, active, onApply, onDelete, deleteLabel, shift = false } = props;
  const removable = onDelete !== undefined;
  const overlay = removable && shift;
  return (
    <div
      data-testid={props.testId}
      data-active={active}
      className={`group relative flex h-10 select-none items-center rounded-lg border transition-transform duration-200 motion-reduce:transition-none ${
        active
          ? "scale-105 border-accent/50 bg-accent-soft shadow-glow"
          : "scale-100 border-hair bg-fill hover:scale-110 hover:border-fill-strong"
      }`}
    >
      {active && (
        <span
          aria-hidden="true"
          className="absolute inset-y-0 left-0 w-0.5 rounded-l-lg bg-accent shadow-bar"
        />
      )}
      <button
        type="button"
        aria-pressed={active}
        onClick={() => {
          if (!(removable && shift)) onApply();
        }}
        className={`us-focus h-full cursor-pointer pl-4 text-xs font-bold tracking-wider uppercase transition-opacity duration-200 ${removable ? "pr-1" : "pr-4"} ${active ? "text-ink" : "text-muted"} ${overlay ? "opacity-30" : ""}`}
      >
        {name}
      </button>
      {removable && !overlay && (
        <button
          type="button"
          aria-label={deleteLabel}
          title={deleteLabel}
          onClick={onDelete}
          className="us-focus flex h-full w-8 items-center justify-center text-danger-ink opacity-0 transition-opacity focus-visible:opacity-100 pointer-coarse:opacity-70"
        >
          <Icon name="trash" size={14} />
        </button>
      )}
      {overlay && (
        <button
          type="button"
          aria-label={deleteLabel}
          title={deleteLabel}
          data-testid="preset-delete-overlay"
          onClick={onDelete}
          className="us-focus group/del absolute inset-0 flex cursor-pointer items-center justify-center rounded-lg bg-danger/5 text-danger-ink/40 transition-colors hover:bg-danger/10 hover:text-danger-ink/70"
        >
          <span className="transition-transform group-hover/del:-rotate-6 group-hover/del:scale-110">
            <Icon name="trash" size={16} />
          </span>
        </button>
      )}
    </div>
  );
}
