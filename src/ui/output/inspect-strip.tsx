// Rôle : bande du mode inspection : un bouton par point de code, agrandi x2.5 au survol, curseur suiveur, défilement automatique aux bords, infobulle U+XXXX, clic vers compart.com, flèches et Échap au clavier.
// Contrainte : le texte n'est peint qu'une fois (une seule bande défilable, pas de champ dessous, le dégradé n'est posé que sur les cellules et jamais sur un parent) ; si le mot de passe est masqué, aucun code ni caractère réel n'est écrit dans le DOM (le clic lit la chaîne gardée en mémoire).
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useT } from "../i18n";
import { Icon } from "../icons";
import {
  cellText,
  compartUrl,
  edgeScrollSpeed,
  FRAME_MS,
  hoverShift,
  INSPECT_SCALE,
  isInvisibleCodePoint,
  nextIndex,
  SHIFT_INSET_PX,
  splitCodePoints,
  unicodeLabel,
} from "./inspect-logic";

/** `prefers-reduced-motion: reduce` au moment de l'appel (pas de défilement automatique animé). */
function prefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches
  );
}

/** Pousse la cellule agrandie vers l'intérieur de la bande si elle en dépasse (`--hover-dx` lu par le CSS). */
function shiftCell(strip: HTMLElement | null, cell: HTMLElement) {
  if (!strip) return;
  const box = strip.getBoundingClientRect();
  // Cellule au repos : position de mise en page (hors transformation) ramenée à l'écran.
  const left = box.left + cell.offsetLeft - strip.scrollLeft;
  const dx = hoverShift(
    { left, right: left + cell.offsetWidth },
    box,
    INSPECT_SCALE,
    SHIFT_INSET_PX,
  );
  cell.style.setProperty("--hover-dx", `${dx}px`);
}

/** Cellule dont la boîte de mise en page contient l'abscisse `x` (dans le contenu de la bande), par dichotomie. */
function cellAt(children: HTMLCollection, x: number): HTMLElement | null {
  let low = 0;
  let high = children.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    const cell = children[mid] as HTMLElement;
    if (x < cell.offsetLeft) high = mid - 1;
    else if (x >= cell.offsetLeft + cell.offsetWidth) low = mid + 1;
    else return cell;
  }
  return null;
}

export function InspectStrip({
  text,
  revealed,
  onExit,
}: {
  text: string;
  /** Mot de passe visible : caractères et codes affichés ; masqué : points seulement. */
  revealed: boolean;
  onExit: () => void;
}) {
  const t = useT();
  const chars = useMemo(() => splitCodePoints(text), [text]);
  const stripRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLDivElement>(null);
  const followerRef = useRef<HTMLDivElement>(null);
  const hoveredRef = useRef<HTMLElement | null>(null);
  const [focusIndex, setFocusIndex] = useState(0);

  // Suivi de la souris : curseur suiveur, cellule « chaude » (agrandie) et défilement automatique aux bords.
  // La cellule chaude est déterminée ici (et non par :hover) : sous un défilement le navigateur ne rafraîchit pas
  // toujours le survol, et le texte passe sous une souris immobile.
  useEffect(() => {
    let pointer = { x: -1, y: -1 };
    let frame = 0;
    let last = performance.now();
    const updateHot = () => {
      const strip = stripRef.current;
      const list = listRef.current;
      if (!strip || !list) return;
      // La cellule survolée se lit dans la mise en page (hors agrandissement) : un agrandissement qui recouvre ses
      // voisines ne déplace donc jamais la cible, et la cellule ne clignote pas quand on la décale vers l'intérieur.
      const box = strip.getBoundingClientRect();
      const inside =
        pointer.x >= box.left &&
        pointer.x <= box.right &&
        pointer.y >= box.top &&
        pointer.y <= box.bottom;
      const cell = inside ? cellAt(list.children, pointer.x - box.left + strip.scrollLeft) : null;
      if (cell !== hoveredRef.current) {
        hoveredRef.current?.removeAttribute("data-hot");
        hoveredRef.current = cell;
        cell?.setAttribute("data-hot", "");
        if (followerRef.current) followerRef.current.style.opacity = cell ? "1" : "0";
      }
      if (cell) shiftCell(strip, cell);
    };
    const onMove = (e: MouseEvent) => {
      pointer = { x: e.clientX, y: e.clientY };
      const follower = followerRef.current;
      if (follower)
        follower.style.transform = `translate(${pointer.x + 12}px, ${pointer.y - 12}px)`;
      updateHot();
    };
    const tick = (now: number) => {
      const strip = stripRef.current;
      const list = listRef.current;
      if (strip && list) {
        const scale = Math.min(4, (now - last) / FRAME_MS);
        const box = strip.getBoundingClientRect();
        const band = list.getBoundingClientRect();
        const speed = edgeScrollSpeed(pointer, {
          left: box.left,
          right: box.right,
          top: band.top,
          bottom: band.bottom,
        });
        if (speed !== 0) {
          strip.scrollLeft += speed * scale;
          updateHot();
        }
      }
      last = now;
      frame = requestAnimationFrame(tick);
    };
    window.addEventListener("mousemove", onMove);
    // Défilement manuel (molette, tactile, flèches) : la cellule sous la souris change aussi.
    const strip = stripRef.current;
    strip?.addEventListener("scroll", updateHot, { passive: true });
    // Avec « réduire les animations » : le défilement manuel reste, pas l'automatique.
    if (!prefersReducedMotion()) frame = requestAnimationFrame(tick);
    return () => {
      window.removeEventListener("mousemove", onMove);
      strip?.removeEventListener("scroll", updateHot);
      cancelAnimationFrame(frame);
    };
  }, []);

  const open = (char: string) => {
    window.open(compartUrl(char), "_blank", "noopener");
    onExit();
  };

  const move = (key: string) => {
    const list = listRef.current;
    if (!list) return;
    const cells = Array.from(list.children) as HTMLElement[];
    const active = cells.indexOf(document.activeElement as HTMLElement);
    const to = nextIndex(active < 0 ? focusIndex : active, key, cells.length);
    setFocusIndex(to);
    const target = cells[to];
    target?.focus();
    target?.scrollIntoView({
      inline: "nearest",
      block: "nearest",
      behavior: "auto",
    });
  };

  return (
    <>
      {createPortal(
        <div ref={followerRef} className="us-follower" aria-hidden="true">
          <div className="flex items-center justify-center rounded-full border border-follower-edge bg-follower p-(--size-follower-pad) text-accent-ink shadow-follower">
            <Icon name="external" size={14} />
          </div>
        </div>,
        document.body,
      )}
      {/* biome-ignore lint/a11y/useSemanticElements: bande de boutons à tabulation itinérante, `group` nommé. */}
      <div
        ref={stripRef}
        role="group"
        aria-label={t("inspect_group_label")}
        data-testid="inspect-strip"
        className="us-inspect-strip"
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.preventDefault();
            e.stopPropagation();
            onExit();
          } else if (["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) {
            e.preventDefault();
            move(e.key);
          }
        }}
      >
        <div ref={listRef} className="us-inspect-list" data-testid="inspect-list">
          {chars.map((char, i) => {
            const invisible = isInvisibleCodePoint(char);
            const label = unicodeLabel(char);
            return (
              <button
                // biome-ignore lint/suspicious/noArrayIndexKey: la position est l'identité d'une cellule (le texte peut se répéter).
                key={i}
                type="button"
                data-testid="inspect-cell"
                data-invisible={invisible || undefined}
                tabIndex={i === focusIndex ? 0 : -1}
                aria-label={revealed ? label : t("inspect_char_hidden", i + 1)}
                title={revealed ? `${label} - ${t("inspect_click")}` : t("inspect_reveal")}
                onClick={(e) => {
                  e.stopPropagation();
                  open(char);
                }}
                onFocus={() => setFocusIndex(i)}
                className="us-inspect-cell us-radiant"
              >
                {cellText(char, revealed)}
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
