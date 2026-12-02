// Rôle : pièces fidèles à l'origine du panneau Configuration (interrupteur, case, champ, curseur, popover d'aide), assemblées par `config-panel.tsx`.
// Contrainte : mêmes structures DOM et mêmes comportements que `legacy/src/components/ui/` et `CheckboxOption` ; styles par les classes `cfg-*` de `src/app/styles.css` ; ajout permis : atteignables au clavier.
import {
  type ChangeEvent,
  type CSSProperties,
  type KeyboardEvent,
  type ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";

import { useT } from "../i18n";
import { Icon } from "../icons";
import { HELP_CLOSE_MS, helpPlacement } from "./config-logic";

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

/** Curseur de l'origine (`Slider.jsx`) : la valeur suit en direct, la validation part au relâchement (souris, doigt, stylet) ou à la touche relevée. */
export function CfgSlider(props: {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  onCommit: (value: number) => void;
}) {
  const { id, label, value, min, max, onChange, onCommit } = props;
  return (
    <div className="flex w-full flex-col gap-2" id={`${id}-wrapper`}>
      <div className="flex items-end justify-between" id={`${id}-header`} />
      <input
        type="range"
        id={id}
        aria-label={label}
        className="cfg-range"
        min={min}
        max={max}
        value={value}
        onChange={(e) => onChange(Number.parseInt(e.target.value, 10))}
        onPointerUp={(e) => onCommit(Number(e.currentTarget.value))}
        onKeyUp={(e: KeyboardEvent<HTMLInputElement>) => {
          if (COMMIT_KEYS.has(e.key)) onCommit(Number(e.currentTarget.value));
        }}
      />
    </div>
  );
}

/** Interrupteur de l'origine (`Toggle.jsx`) : libellé en capitales à gauche, bouton à droite ; `secondary` = trait d'accent à gauche. */
export function CfgToggle(props: {
  id: string;
  checked: boolean;
  onChange: (next: boolean) => void;
  label: ReactNode;
  secondary?: boolean;
  className?: string;
}) {
  const { id, checked, onChange, label, secondary, className = "" } = props;
  return (
    <label className={`cfg-toggle ${secondary ? "cfg-secondary" : ""} ${className}`}>
      <span className="cfg-label">{label}</span>
      <input
        type="checkbox"
        role="switch"
        aria-checked={checked}
        id={id}
        className="cfg-switch"
        checked={checked}
        onChange={(e) => onChange(e.target.checked)}
      />
    </label>
  );
}

/** Case de l'origine (`CheckboxOption`) : estompée en violet quand un jeu étendu l'inclut. */
export function CfgCheck(props: {
  id: string;
  label: string;
  checked: boolean;
  onChange: () => void;
  tooltip: string;
  included: boolean;
}) {
  const { id, label, checked, onChange, tooltip, included } = props;
  return (
    <label
      htmlFor={id}
      title={tooltip}
      className="cfg-check"
      data-checked={checked ? "" : undefined}
      data-included={included ? "" : undefined}
    >
      <div className="cfg-check-box">
        {checked && <Icon name="check" size={12} strokeWidth={3} />}
      </div>
      <input
        type="checkbox"
        id={id}
        className="cfg-check-input"
        checked={checked}
        onChange={onChange}
      />
      <span className="cfg-check-text">{label}</span>
    </label>
  );
}

/** Champ de l'origine (`Input.jsx`) : libellé, pictogramme à gauche, élément à droite (bouton « Supprimer le doublon »). */
export function CfgField(props: {
  id: string;
  label: ReactNode;
  ariaLabel: string;
  icon: ReactNode;
  value: string;
  placeholder: string;
  onChange: (e: ChangeEvent<HTMLInputElement>) => void;
  rightElement?: ReactNode;
  conflict?: boolean;
  /** Marge droite de 1,5 rem (champs « obligatoires » et « interdits », comme l'origine). */
  wide?: boolean;
  style?: CSSProperties;
}) {
  const { id, label, ariaLabel, icon, rightElement, conflict, wide } = props;
  return (
    <div className="cfg-field" id={`${id}-wrapper`}>
      {/* biome-ignore lint/a11y/noLabelWithoutControl: comme à l'origine, le libellé n'est pas lié au champ (son bouton d'aide est le seul contrôle qu'il contient) ; le champ porte un aria-label. */}
      <label className="cfg-label" id={`${id}-label`}>
        {label}
      </label>
      <div className="cfg-input-wrap" id={`${id}-container`}>
        <div className="cfg-input-icon" id={`${id}-icon`}>
          {icon}
        </div>
        <input
          id={id}
          aria-label={ariaLabel}
          className="cfg-input"
          data-conflict={conflict ? "" : undefined}
          data-wide={wide ? "" : undefined}
          placeholder={props.placeholder}
          value={props.value}
          onChange={props.onChange}
        />
        {rightElement && (
          <div className="cfg-input-right" id={`${id}-right-content`}>
            {rightElement}
          </div>
        )}
      </div>
    </div>
  );
}

/**
 * Popover d'aide de l'origine (`HelpPopover.jsx`) : s'ouvre au clic, se ferme 600 ms après que la souris a quitté le bouton
 * et la bulle, au clic extérieur ; la carte parente reste « survolée » tant qu'il est ouvert. Ajout : Échap ferme.
 */
export function CfgHelp({ title, content }: { title: string; content: string }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState({ top: 0, left: 0 });
  const trigger = useRef<HTMLSpanElement>(null);
  const button = useRef<HTMLButtonElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const cancelClose = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const scheduleClose = () => {
    cancelClose();
    timer.current = setTimeout(() => setOpen(false), HELP_CLOSE_MS);
  };

  // Carte parente en « survol forcé » : la carte du socle, ou le cadre en verre qui porte les onglets.
  useEffect(() => {
    const el = trigger.current;
    if (!el || !open) return;
    const card =
      el.closest<HTMLElement>("[data-us-card]") ??
      el.closest<HTMLElement>('[role="tabpanel"]')?.parentElement ??
      null;
    if (!card) return;
    card.dataset.forceHover = "";
    return () => {
      delete card.dataset.forceHover;
    };
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (popover.current?.contains(target) || trigger.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => cancelClose, [cancelClose]);

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: le survol ne fait que retarder la fermeture ; le bouton qu'il contient est atteignable au clavier.
    <span
      className="help-trigger-wrapper cfg-help-wrap"
      ref={trigger}
      onMouseEnter={cancelClose}
      onMouseLeave={scheduleClose}
    >
      <button
        type="button"
        ref={button}
        className="help-trigger-btn cfg-help-btn"
        data-open={open ? "" : undefined}
        aria-label={t("help")}
        aria-expanded={open}
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          if (!open && button.current) {
            setPlace(helpPlacement(button.current.getBoundingClientRect(), window.scrollX));
          }
          setOpen(!open);
        }}
      >
        <Icon name="info" size={14} />
      </button>
      {open &&
        createPortal(
          // biome-ignore lint/a11y/noStaticElementInteractions: le survol de la bulle ne fait que retarder la fermeture (Échap et le bouton Fermer restent).
          <div
            ref={popover}
            className="glass-popover cfg-help-pop"
            style={{ top: place.top, left: place.left }}
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
          >
            <button
              type="button"
              className="close-btn cfg-help-close"
              aria-label={t("about_close")}
              onClick={(e) => {
                e.stopPropagation();
                setOpen(false);
              }}
            >
              <Icon name="close" size={14} />
            </button>
            <h4>{title}</h4>
            <div>{content}</div>
          </div>,
          document.body,
        )}
    </span>
  );
}
