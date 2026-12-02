// Rôle : popover d'aide (clic sur le bouton info) : se ferme 600 ms après que la souris a quitté le bouton et le popover, au clic extérieur, à Échap ou au défilement.
// Contrainte : comme `legacy/.../HelpPopover.jsx` ; la carte parente reste « survolée » (`data-force-hover`) tant qu'il est ouvert ; rendu dans `document.body`.
import { type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useT } from "../i18n";
import { Icon } from "../icons";
import {
  HELP_CLOSE_DELAY_MS,
  POPOVER_WIDTH,
  type PopoverPlace,
  placePopover,
} from "./popover-position";

export function HelpPopover({ title, children }: { title: string; children: ReactNode }) {
  const t = useT();
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState<PopoverPlace>({ top: 0, left: 0 });
  const trigger = useRef<HTMLButtonElement>(null);
  const popover = useRef<HTMLDivElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const titleId = useId();

  const cancelClose = useCallback(() => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  const scheduleClose = () => {
    cancelClose();
    timer.current = setTimeout(() => setOpen(false), HELP_CLOSE_DELAY_MS);
  };

  // La carte parente reste en survol tant que l'aide est ouverte.
  useEffect(() => {
    const card = trigger.current?.closest<HTMLElement>("[data-us-card]");
    if (!card || !open) return;
    card.dataset.forceHover = "";
    return () => {
      delete card.dataset.forceHover;
    };
  }, [open]);

  // Fermeture : clic extérieur, Échap, défilement ou redimensionnement.
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      const target = e.target as Node;
      if (popover.current?.contains(target) || trigger.current?.contains(target)) return;
      setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        trigger.current?.focus();
      }
    };
    const close = () => setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    return () => {
      cancelClose();
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
    };
  }, [open, cancelClose]);

  const toggle = () => {
    if (!open && trigger.current) {
      setPlace(placePopover(trigger.current.getBoundingClientRect(), window.innerWidth));
    }
    cancelClose();
    setOpen(!open);
  };

  return (
    <span className="ml-2 inline-flex items-center">
      <button
        ref={trigger}
        onMouseEnter={cancelClose}
        onMouseLeave={() => open && scheduleClose()}
        type="button"
        aria-label={t("help")}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={toggle}
        className={`us-focus flex size-6 items-center justify-center rounded-full transition-colors hover:text-accent ${open ? "text-accent" : "text-muted"}`}
      >
        <Icon name="info" size={14} />
      </button>
      {open &&
        createPortal(
          <div
            ref={popover}
            role="dialog"
            aria-labelledby={titleId}
            style={{ top: place.top, left: place.left, width: POPOVER_WIDTH }}
            className="net-glass us-pop fixed z-50 rounded-2xl p-4 text-ink"
            onMouseEnter={cancelClose}
            onMouseLeave={scheduleClose}
          >
            <button
              type="button"
              aria-label={t("about_close")}
              onClick={() => setOpen(false)}
              className="us-focus absolute top-2 right-2 flex size-6 items-center justify-center rounded-full text-muted hover:bg-fill"
            >
              <Icon name="close" size={14} />
            </button>
            <h4 id={titleId} className="mb-2 pr-6 text-sm font-semibold">
              {title}
            </h4>
            <div className="text-xs leading-relaxed text-muted">{children}</div>
          </div>,
          document.body,
        )}
    </span>
  );
}
