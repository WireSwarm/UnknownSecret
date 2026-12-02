// Rôle : palette de commandes Ctrl+K, façon Spotlight : on tape, on filtre, Entrée exécute ; actions de la coquille (thème, langue, onglets, code source, à propos, aide) et du mot de passe (régénérer, copier).
// Contrainte : `<dialog>` natif ; filtre sans accents ni casse ; les touches affichées viennent de la table `shortcuts.ts`.
import { useEffect, useMemo, useRef, useState } from "react";

import type { TranslationKey } from "@/core";
import { useT } from "../i18n";
import { Icon, type IconName } from "../icons";
import { useDialogOpen } from "../kit/modal";
import { type Command, keysLabel, shortcutOf } from "../shortcuts";
import { useApp } from "../store";
import { useTheme } from "../theme";
import { otherLang, REPO_URL, runCommand } from "./commands";
import { useOverlays } from "./overlays";

interface PaletteCommand {
  readonly id: string;
  readonly label: string;
  readonly group: TranslationKey;
  readonly icon: IconName;
  readonly keys?: string;
  readonly run: () => void;
}

/** Minuscules sans accents, pour filtrer « theme » comme « Thème ». */
export function normalize(text: string): string {
  return text.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase();
}

/** Garde les commandes dont chaque mot tapé apparaît dans le libellé. */
export function filterCommands<T extends { label: string }>(all: readonly T[], query: string): T[] {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return all.filter((c) => words.every((w) => normalize(c.label).includes(w)));
}

function useCommands(): PaletteCommand[] {
  const t = useT();
  const lang = useApp((s) => s.lang);
  const setLang = useApp((s) => s.setLang);
  const setTheme = useTheme((s) => s.setChoice);
  return useMemo(() => {
    const keysOf = (c: Command) => {
      const s = shortcutOf(c);
      return s ? keysLabel(s) : undefined;
    };
    const via = (c: Command) => () => runCommand(c);
    const nav: PaletteCommand[] = [
      {
        id: "tab-config",
        label: t("tab_config"),
        group: "palette_group_nav",
        icon: "settings",
        keys: keysOf({ kind: "tab", tab: "config" }),
        run: via({ kind: "tab", tab: "config" }),
      },
      {
        id: "tab-history",
        label: t("tab_history"),
        group: "palette_group_nav",
        icon: "clock",
        keys: keysOf({ kind: "tab", tab: "history" }),
        run: via({ kind: "tab", tab: "history" }),
      },
    ];
    const password: PaletteCommand[] = [
      {
        id: "regenerate",
        label: t("regenerate"),
        group: "palette_group_action",
        icon: "dice",
        keys: keysOf({ kind: "regenerate" }),
        run: via({ kind: "regenerate" }),
      },
      {
        id: "copy",
        label: t("copy_password"),
        group: "palette_group_action",
        icon: "copy",
        keys: keysOf({ kind: "copy" }),
        run: via({ kind: "copy" }),
      },
    ];
    const themes = (["system", "light", "dark"] as const).map(
      (c): PaletteCommand => ({
        id: `theme-${c}`,
        label: `${t("theme_label")} : ${t(`theme_${c}`)}`,
        group: "palette_group_display",
        icon: c === "dark" ? "moon" : c === "light" ? "sun" : "system",
        keys: c === "system" ? keysOf({ kind: "theme" }) : undefined,
        run: () => setTheme(c),
      }),
    );
    const next = otherLang(lang);
    const display: PaletteCommand[] = [
      ...themes,
      {
        id: "lang",
        label: `${t("menu_lang")} : ${next === "fr" ? "Français" : "English"}`,
        group: "palette_group_display",
        icon: "globe",
        keys: keysOf({ kind: "lang" }),
        run: () => setLang(next),
      },
      {
        id: "help",
        label: t("help_title"),
        group: "palette_group_display",
        icon: "keyboard",
        keys: keysOf({ kind: "help" }),
        run: via({ kind: "help" }),
      },
      {
        id: "about",
        label: t("menu_about"),
        group: "palette_group_display",
        icon: "info",
        run: () => useOverlays.getState().setAbout(true),
      },
      {
        id: "source",
        label: t("menu_source_code"),
        group: "palette_group_display",
        icon: "github",
        run: () => void window.open(REPO_URL, "_blank", "noopener,noreferrer"),
      },
    ];
    return [...nav, ...password, ...display];
  }, [t, lang, setLang, setTheme]);
}

/** La palette, montée une fois par la coquille. */
export function Palette() {
  const open = useOverlays((s) => s.palette);
  const setOpen = useOverlays((s) => s.setPalette);
  const t = useT();
  const all = useCommands();
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const dialog = useRef<HTMLDialogElement>(null);
  const list = filterCommands(all, query);
  useDialogOpen(dialog, open);

  useEffect(() => {
    if (open) {
      setQuery("");
      setActive(0);
    }
  }, [open]);

  const runAt = (i: number) => {
    const c = list[i];
    setOpen(false);
    // Après la fermeture : la commande peut ouvrir un autre dialogue.
    if (c) requestAnimationFrame(() => c.run());
  };

  return (
    <dialog
      ref={dialog}
      aria-label={t("palette_title")}
      className="net-glass mx-auto mt-24 w-[min(38rem,90vw)] rounded-3xl p-2 text-ink backdrop:bg-transparent"
      onClose={() => setOpen(false)}
      onClick={(e) => {
        if (e.target === e.currentTarget) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setActive((a) => Math.min(a + 1, list.length - 1));
        }
        if (e.key === "ArrowUp") {
          e.preventDefault();
          setActive((a) => Math.max(a - 1, 0));
        }
        if (e.key === "Enter") {
          e.preventDefault();
          runAt(active);
        }
      }}
    >
      <label className="flex h-12 items-center gap-3 border-b border-hair px-3 text-muted">
        <Icon name="command" size={20} />
        <input
          aria-label={t("palette_input")}
          placeholder={t("palette_placeholder")}
          className="min-w-0 flex-1 bg-transparent text-xl text-ink outline-none placeholder:text-muted"
          value={query}
          autoFocus
          onChange={(e) => {
            setQuery(e.currentTarget.value);
            setActive(0);
          }}
        />
      </label>
      <ul className="max-h-96 overflow-y-auto pt-1">
        {list.map((c, i) => (
          <li key={c.id}>
            {list[i - 1]?.group !== c.group && (
              <div className="px-3 pt-2 pb-1 text-xs font-semibold text-muted">{t(c.group)}</div>
            )}
            <button
              type="button"
              aria-current={i === active ? "true" : undefined}
              className={`us-focus flex h-10 w-full items-center gap-3 rounded-xl px-2.5 text-left text-sm ${i === active ? "bg-accent text-accent-ink" : ""}`}
              onMouseEnter={() => setActive(i)}
              onClick={() => runAt(i)}
            >
              <span className="flex size-6 items-center justify-center rounded-md bg-fill text-ink">
                <Icon name={c.icon} size={14} />
              </span>
              <span className="min-w-0 flex-1 truncate">{c.label}</span>
              {c.keys && (
                <kbd
                  className={`rounded-md px-1.5 text-xs ${i === active ? "bg-glyph/20" : "bg-fill text-muted"}`}
                >
                  {c.keys}
                </kbd>
              )}
            </button>
          </li>
        ))}
        {list.length === 0 && <li className="px-3 py-2 text-sm text-muted">{t("palette_none")}</li>}
      </ul>
    </dialog>
  );
}
