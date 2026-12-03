// Rôle : champ du mot de passe en capsule (lecture seule, masqué par défaut, clic = copie) avec ses trois boutons : loupe, œil, dé ; points du masquage rendus ici, bande d'inspection en mode inspection.
// Contrainte : masqué, le vrai mot de passe n'est pas dans le DOM (ni texte caché ni attribut) : seulement des points U+2022 en Inter ; la copie lit le magasin, pas le DOM.
import { useT } from "../i18n";
import { DiceIcon, Icon } from "../icons";
import { InspectStrip } from "./inspect-strip";

const BULLET = "•";

export function PasswordField({
  password,
  scramble,
  visible,
  inspecting,
  onCopy,
  onToggleVisible,
  onToggleInspect,
  onRegenerate,
}: {
  password: string;
  /** Glisser du curseur de longueur en cours : `text` brouillé (visible) ou seulement la `length` pour les points. */
  scramble: { active: boolean; length: number; text: string };
  visible: boolean;
  inspecting: boolean;
  onCopy: () => void;
  onToggleVisible: () => void;
  onToggleInspect: () => void;
  onRegenerate: () => void;
}) {
  const t = useT();
  // Texte montré : le brouillé pendant le glisser (visible), sinon le mot de passe.
  const shown = scramble.active && visible ? scramble.text : password;
  // Combien de points : un par point de code (la longueur du curseur pendant le glisser).
  const count = scramble.active ? scramble.length : [...password].length;
  const pulse = scramble.active ? "motion-safe:animate-pulse" : "";

  const buttons = (
    <div
      id="main-password-input-right-content"
      className="absolute right-3 flex h-full items-center gap-2"
    >
      <button
        type="button"
        id="toggle-inspect-btn"
        data-testid="toggle-inspect"
        className="us-icon-btn"
        aria-pressed={inspecting}
        title={inspecting ? t("stop_inspecting") : t("inspect_characters")}
        aria-label={inspecting ? t("stop_inspecting") : t("inspect_characters")}
        onClick={(e) => {
          e.stopPropagation();
          onToggleInspect();
        }}
      >
        <Icon name="search" size={22} />
      </button>
      <button
        type="button"
        id="toggle-visibility-btn"
        data-testid="toggle-visibility"
        className="us-icon-btn"
        aria-pressed={visible}
        title={visible ? t("hide") : t("show")}
        aria-label={visible ? t("hide") : t("show")}
        onClick={(e) => {
          e.stopPropagation();
          onToggleVisible();
        }}
      >
        <Icon name={visible ? "eye-off" : "eye"} size={22} />
      </button>
      <button
        type="button"
        id="regen-password-btn"
        data-testid="regenerate"
        data-tone="primary"
        className="us-icon-btn z-100"
        title={t("regenerate")}
        aria-label={t("regenerate")}
        onClick={(e) => {
          e.stopPropagation();
          onRegenerate();
        }}
      >
        <DiceIcon size={22} />
      </button>
    </div>
  );

  if (inspecting) {
    return (
      <div className="relative mb-1 flex w-full items-center" id="inspection-wrapper">
        <div
          id="main-password-input"
          data-testid="password-field"
          data-mode="inspect"
          className={`us-secret ${pulse}`}
          data-inspect=""
        >
          <InspectStrip text={shown} revealed={visible} onExit={onToggleInspect} />
        </div>
        {buttons}
      </div>
    );
  }

  return (
    <div className="relative mb-1 flex w-full items-center">
      {/* biome-ignore lint/a11y/useSemanticElements: la capsule contient du texte seul et les boutons-icônes sont ses frères ; un vrai <button> ne pourrait pas les contenir. */}
      <div
        id="main-password-input"
        data-testid="password-field"
        data-mode={visible ? "visible" : "hidden"}
        data-length={count}
        role="button"
        tabIndex={0}
        aria-label={visible ? undefined : t("password_hidden_label", count)}
        className={`us-secret ${pulse}`}
        onClick={onCopy}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onCopy();
          }
        }}
      >
        <div className="us-secret-text" data-testid="password-text-box">
          {visible ? (
            <span data-testid="password-text">{shown}</span>
          ) : (
            <span aria-hidden="true" data-testid="password-dots" className="us-secret-dots">
              {Array.from({ length: count }, (_, i) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: les points sont identiques, la position est leur identité.
                <span key={i} className="us-dot">
                  {BULLET}
                </span>
              ))}
            </span>
          )}
        </div>
      </div>
      {buttons}
    </div>
  );
}
