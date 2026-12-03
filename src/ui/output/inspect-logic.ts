// Rôle : logique pure du mode inspection : découpage en points de code, code U+XXXX, adresse compart.com, caractères invisibles, vitesse de défilement aux bords, décalage de l'agrandissement.
// Contrainte : aucun DOM ni React ; les constantes (zone de 60 px, vitesse maximale de 6 px par image, agrandissement x2.5) sont celles de l'origine (GeneratorPanel.jsx:183-227, index.css:941).

/** Zone de bord qui déclenche le défilement, en pixels. */
export const EDGE_SIZE_PX = 60;
/** Vitesse maximale de défilement, en pixels par image à 60 Hz. */
export const MAX_SCROLL_SPEED = 6;
/** Tolérance verticale autour de la bande pour que la souris compte, en pixels. */
export const VERTICAL_TOLERANCE_PX = 20;
/** Agrandissement du caractère survolé (identique au `scale` du CSS). */
export const INSPECT_SCALE = 2.5;
/** Marge gardée entre la cellule agrandie et le bord de la bande, en pixels (arrondis de mise en page). */
export const SHIFT_INSET_PX = 2;
/** Durée d'une image de référence, en ms (60 Hz). */
export const FRAME_MS = 1000 / 60;

/** Un élément par POINT DE CODE (jamais par unité UTF-16 : un emoji reste entier). */
export function splitCodePoints(text: string): string[] {
  return Array.from(text);
}

/** Code hexadécimal en majuscules, sur 4 chiffres au moins (comme l'URL d'origine). */
export function codePointHex(char: string): string {
  return (char.codePointAt(0) ?? 0).toString(16).toUpperCase().padStart(4, "0");
}

/** `U+0077`. */
export function unicodeLabel(char: string): string {
  return `U+${codePointHex(char)}`;
}

/** Page du caractère chez compart.com (seule sortie vers un tiers, ouverte avec `noopener`). */
export function compartUrl(char: string): string {
  return `https://www.compart.com/en/unicode/${unicodeLabel(char)}`;
}

// Sans glyphe visible ou sans largeur : contrôles, formats (U+200B, U+00AD...), marques combinantes, séparateurs,
// espaces, non assignés, usage privé, demi-paires isolées.
const INVISIBLE = /^[\p{Cc}\p{Cf}\p{Mn}\p{Me}\p{Zs}\p{Zl}\p{Zp}\p{Cn}\p{Co}\p{Cs}]$/u;

/** Vrai si le point de code ne se voit pas (la cellule reçoit alors un repère pointillé). */
export function isInvisibleCodePoint(char: string): boolean {
  return INVISIBLE.test(char);
}

/** Texte peint dans la cellule : le caractère (espace rendu insécable) ou un point quand le mot de passe est masqué. */
export function cellText(char: string, revealed: boolean): string {
  if (!revealed) return "•";
  return char === " " ? " " : char;
}

export interface Box {
  left: number;
  right: number;
  top: number;
  bottom: number;
}

/**
 * Vitesse de défilement horizontal (px par image à 60 Hz), négative vers la gauche : 0 hors des zones de bord,
 * proportionnelle à la proximité du bord dans la zone de 60 px, maximale (6) sur le bord lui-même.
 */
export function edgeScrollSpeed(
  pointer: { x: number; y: number },
  box: Box,
  options: { edge?: number; max?: number; vertical?: number } = {},
): number {
  const edge = options.edge ?? EDGE_SIZE_PX;
  const max = options.max ?? MAX_SCROLL_SPEED;
  const vertical = options.vertical ?? VERTICAL_TOLERANCE_PX;
  if (pointer.y < box.top - vertical || pointer.y > box.bottom + vertical) return 0;
  if (pointer.x >= box.left && pointer.x <= box.left + edge) {
    return -(max * (1 - (pointer.x - box.left) / edge));
  }
  if (pointer.x <= box.right && pointer.x >= box.right - edge) {
    return max * (1 - (box.right - pointer.x) / edge);
  }
  return 0;
}

/**
 * Décalage horizontal qui garde la cellule agrandie entièrement dans la bande visible : la cellule grossit autour
 * de son centre ; si elle dépasse d'un bord, on la pousse vers l'intérieur de ce qui dépasse. `inset` garde une marge
 * (les largeurs de mise en page sont arrondies au pixel, l'erreur est multipliée par l'agrandissement).
 */
export function hoverShift(
  cell: { left: number; right: number },
  strip: { left: number; right: number },
  scale = INSPECT_SCALE,
  inset = 0,
): number {
  const center = (cell.left + cell.right) / 2;
  const half = ((cell.right - cell.left) / 2) * scale;
  const left = center - half;
  const right = center + half;
  const min = strip.left + inset;
  const max = strip.right - inset;
  if (right - left >= max - min) return min - left;
  if (left < min) return min - left;
  if (right > max) return max - right;
  return 0;
}

/** Index voisin pour les flèches, borné à la liste ; Début et Fin vont aux extrémités. */
export function nextIndex(current: number, key: string, count: number): number {
  if (count <= 0) return 0;
  if (key === "ArrowLeft") return Math.max(0, current - 1);
  if (key === "ArrowRight") return Math.min(count - 1, current + 1);
  if (key === "Home") return 0;
  if (key === "End") return count - 1;
  return current;
}
