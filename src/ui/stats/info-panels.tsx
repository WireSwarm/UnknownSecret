// Rôle : panneaux d'information sous les cartes Bcrypt et Compatibilité : panneau bleu (explication) et panneau jaune (limite dépassée, risque de compatibilité) avec son bouton d'action.
// Contrainte : textes par les clés d'origine ; le panneau jaune n'existe qu'avec le panneau bleu ouvert, comme à l'origine ; tailles de `PasswordStats.jsx`.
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
    <section id={id} aria-label={title} className="fid-fade fid-info">
      <Icon name={icon} size={18} className="fid-info-icon" />
      <div className="min-w-0 flex-1">
        <h4>{title}</h4>
        <p>{text}</p>
      </div>
      <button
        type="button"
        aria-label={t("about_close")}
        onClick={onClose}
        className="us-focus fid-info-close"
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
    <section id={id} aria-label={title} className="fid-fade fid-warn">
      <div className="fid-warn-head">
        <Icon name="warn" size={14} />
        <h5>{title}</h5>
      </div>
      <p>{text}</p>
      <button
        type="button"
        data-testid={actionTestId}
        onClick={onAction}
        className="us-focus fid-warn-btn"
      >
        {action}
      </button>
    </section>
  );
}
