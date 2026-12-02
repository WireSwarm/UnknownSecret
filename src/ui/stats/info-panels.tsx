// Rôle : panneaux d'information sous les cartes Bcrypt et Compatibilité : panneau bleu (explication) et panneau jaune (limite dépassée, risque de compatibilité) avec son bouton d'action.
// Contrainte : textes par les clés d'origine ; le panneau jaune n'existe qu'avec le panneau bleu ouvert, comme à l'origine.
import { useT } from "../i18n";
import { Icon, type IconName } from "../icons";

export function InfoPanel({
  id,
  icon,
  title,
  text,
  onClose,
}: {
  id: string;
  icon: IconName;
  title: string;
  text: string;
  onClose: () => void;
}) {
  const t = useT();
  return (
    <section
      id={id}
      aria-label={title}
      className="us-fade-in flex items-start gap-3 rounded-xl border border-info/25 bg-info/10 p-3"
    >
      <span className="mt-0.5 shrink-0 text-info">
        <Icon name={icon} size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <h4 className="text-sm font-bold text-ink">{title}</h4>
        <p className="mt-1 text-xs leading-normal text-muted">{text}</p>
      </div>
      <button
        type="button"
        aria-label={t("about_close")}
        onClick={onClose}
        className="us-focus flex size-6 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:text-ink"
      >
        <Icon name="close" size={14} />
      </button>
    </section>
  );
}

export function WarnPanel({
  id,
  title,
  text,
  action,
  onAction,
  actionTestId,
}: {
  id: string;
  title: string;
  text: string;
  action: string;
  onAction: () => void;
  actionTestId: string;
}) {
  return (
    <section
      id={id}
      aria-label={title}
      className="us-fade-in flex flex-col gap-1.5 rounded-xl border border-caution/25 bg-caution/10 p-3"
    >
      <h5 className="flex items-center gap-1.5 text-xs font-bold text-caution">
        <Icon name="warn" size={14} />
        {title}
      </h5>
      <p className="text-2xs leading-snug text-ink">{text}</p>
      <button
        type="button"
        data-testid={actionTestId}
        onClick={onAction}
        className="us-focus mt-1 self-start rounded-full border border-caution/40 bg-caution/15 px-3 py-1 text-2xs font-semibold text-caution transition-colors hover:bg-caution/25"
      >
        {action}
      </button>
    </section>
  );
}
