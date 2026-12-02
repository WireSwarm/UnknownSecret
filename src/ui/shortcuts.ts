// Rôle : table pure des raccourcis clavier globaux (touche vers commande), source unique de la résolution, de l'aide `?` et de la palette.
// Contrainte : `Ctrl+K` marche partout ; les touches nues (`?`, `t`, `l`, `r`, `c`, `g` puis une lettre) jamais dans un champ ni un dialogue. Sans DOM.
import type { TranslationKey } from "@/core";
import type { Tab } from "./store";

export type Command =
  | { kind: "palette" }
  | { kind: "help" }
  | { kind: "tab"; tab: Tab }
  | { kind: "theme" }
  | { kind: "lang" }
  | { kind: "regenerate" }
  | { kind: "copy" };

export type ShortcutGroup = "general" | "password";

export interface Shortcut {
  readonly id: string;
  readonly command: Command;
  readonly group: ShortcutGroup;
  /** Libellé affiché dans l'aide (clé de traduction). */
  readonly label: TranslationKey;
  /** Touche nue (comparée en minuscules sauf `?`), ou la touche qui suit `g` si `chord`. */
  readonly key: string;
  /** `Ctrl` ou `Cmd` requis : valable même dans un champ. */
  readonly mod?: boolean;
  /** Précédée de `g` (la touche `g` « arme » la séquence). */
  readonly chord?: boolean;
}

export const SHORTCUTS: readonly Shortcut[] = [
  {
    id: "palette",
    command: { kind: "palette" },
    group: "general",
    label: "help_palette",
    key: "k",
    mod: true,
  },
  { id: "help", command: { kind: "help" }, group: "general", label: "help_help", key: "?" },
  {
    id: "tab-config",
    command: { kind: "tab", tab: "config" },
    group: "general",
    label: "help_tab_config",
    key: "c",
    chord: true,
  },
  {
    id: "tab-history",
    command: { kind: "tab", tab: "history" },
    group: "general",
    label: "help_tab_history",
    key: "h",
    chord: true,
  },
  { id: "theme", command: { kind: "theme" }, group: "general", label: "help_theme", key: "t" },
  { id: "lang", command: { kind: "lang" }, group: "general", label: "help_lang", key: "l" },
  {
    id: "regenerate",
    command: { kind: "regenerate" },
    group: "password",
    label: "help_regenerate",
    key: "r",
  },
  { id: "copy", command: { kind: "copy" }, group: "password", label: "help_copy", key: "c" },
];

/** Texte de la touche pour l'affichage : `Ctrl+K`, `g c`, `t`. */
export function keysLabel(s: Shortcut): string {
  if (s.mod) return `Ctrl+${s.key.toUpperCase()}`;
  return s.chord ? `g ${s.key}` : s.key;
}

/** Raccourci d'une commande (pour afficher sa touche dans la palette). */
export function shortcutOf(command: Command): Shortcut | undefined {
  return SHORTCUTS.find((s) => JSON.stringify(s.command) === JSON.stringify(command));
}

/** Résultat d'un appui : une commande éventuelle, et si la touche `g` est armée pour la suivante. */
export interface KeyResult {
  readonly command: Command | null;
  readonly armed: boolean;
}

type KeyLike = Pick<KeyboardEvent, "key" | "ctrlKey" | "metaKey" | "shiftKey" | "altKey">;

/** Commande d'un appui ; `armed` dit si `g` vient d'être tapé, `typing` si le focus est dans un champ ou un dialogue. */
export function commandFor(e: KeyLike, armed: boolean, typing: boolean): KeyResult {
  const none: KeyResult = { command: null, armed: false };
  const mod = e.ctrlKey || e.metaKey;
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (mod && !e.altKey) {
    const hit = SHORTCUTS.find((s) => s.mod && s.key === key);
    return hit ? { command: hit.command, armed: false } : none;
  }
  if (typing || mod || e.altKey) return none;
  if (armed) {
    const hit = SHORTCUTS.find((s) => s.chord && s.key === key);
    return hit ? { command: hit.command, armed: false } : none;
  }
  if (key === "g" && !e.shiftKey) return { command: null, armed: true };
  const hit = SHORTCUTS.find((s) => !s.mod && !s.chord && s.key === key);
  return hit ? { command: hit.command, armed: false } : none;
}

/** Vrai si l'événement vient d'un champ ou d'un dialogue : les touches nues ne le concernent pas. */
export function isTyping(target: EventTarget | null): boolean {
  if (typeof HTMLElement === "undefined" || !(target instanceof HTMLElement)) return false;
  return (
    target.isContentEditable ||
    ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName) ||
    target.closest("dialog") !== null
  );
}
