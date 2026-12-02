// Rôle : en-tête de verre : empreinte flottante, nom et sous-titre, bascule de langue FR et EN, bascule de thème, palette et menu (code source, à propos, raccourcis, retour ERP).
// Contrainte : le flottement d'origine ne touche que le logo et est coupé par `prefers-reduced-motion` (défaut Q2) ; lien de retour ERP seulement si `__LIEN_ERP__` n'est pas vide.
import { useEffect, useRef, useState } from "react";

import type { Language } from "@/core";
import logoMark from "../../app/logo-mark.svg?inline";
import { useT } from "../i18n";
import { Icon, type IconName } from "../icons";
import { IconButton } from "../kit/icon-button";
import { useApp } from "../store";
import { useTheme } from "../theme";
import { REPO_URL } from "./commands";
import { useOverlays } from "./overlays";

const THEME_ICON: Record<"system" | "light" | "dark", IconName> = {
  system: "system",
  light: "sun",
  dark: "moon",
};

function LangSwitch() {
  const lang = useApp((s) => s.lang);
  const setLang = useApp((s) => s.setLang);
  const t = useT();
  return (
    <fieldset
      aria-label={t("menu_lang")}
      className="m-0 flex rounded-full bg-fill p-0.5 border-0"
      data-testid="lang-switch"
    >
      {(["fr", "en"] as const satisfies readonly Language[]).map((l) => (
        <button
          key={l}
          type="button"
          lang={l}
          aria-pressed={lang === l}
          title={l === "fr" ? "Français" : "English"}
          onClick={() => setLang(l)}
          className={`us-focus h-7 rounded-full px-2 text-xs sm:px-2.5 font-semibold uppercase transition-colors ${lang === l ? "bg-accent text-accent-ink" : "text-muted hover:text-ink"}`}
        >
          {l.toUpperCase()}
        </button>
      ))}
    </fieldset>
  );
}

function MenuItem(props: { icon: IconName; label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      role="menuitem"
      onClick={props.onClick}
      className="us-focus flex h-9 w-full items-center gap-3 rounded-xl px-3 text-left text-sm hover:bg-fill"
    >
      <Icon name={props.icon} size={16} />
      {props.label}
    </button>
  );
}

function Menu() {
  const [open, setOpen] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const t = useT();
  const retour = __LIEN_ERP__;
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => {
      if (!box.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const linkClass =
    "us-focus flex h-9 w-full items-center gap-3 rounded-xl px-3 text-left text-sm hover:bg-fill";
  return (
    <div ref={box} className="relative">
      <IconButton
        icon={open ? "close" : "menu"}
        label={t("toggle_menu")}
        aria-expanded={open}
        aria-haspopup="menu"
        data-testid="menu-toggle"
        onClick={() => setOpen(!open)}
      />
      {open && (
        <div
          role="menu"
          className="net-glass us-pop absolute top-full right-0 z-40 mt-2 w-56 rounded-2xl p-1.5"
        >
          <a
            role="menuitem"
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className={linkClass}
            onClick={() => setOpen(false)}
          >
            <Icon name="github" size={16} />
            <span className="flex-1">{t("menu_source_code")}</span>
            <Icon name="external" size={14} />
          </a>
          <MenuItem
            icon="command"
            label={t("palette_title")}
            onClick={() => {
              setOpen(false);
              requestAnimationFrame(() => useOverlays.getState().setPalette(true));
            }}
          />
          <MenuItem
            icon="info"
            label={t("menu_about")}
            onClick={() => {
              setOpen(false);
              useOverlays.getState().setAbout(true);
            }}
          />
          <MenuItem
            icon="keyboard"
            label={t("menu_shortcuts")}
            onClick={() => {
              setOpen(false);
              useOverlays.getState().setHelp(true);
            }}
          />
          {retour !== "" && (
            <a role="menuitem" href={retour} className={linkClass} data-testid="erp-back">
              <Icon name="back" size={16} />
              {t("erp_back")}
            </a>
          )}
        </div>
      )}
    </div>
  );
}

export function Header() {
  const t = useT();
  const choice = useTheme((s) => s.choice);
  const cycle = useTheme((s) => s.cycle);
  return (
    <header className="net-glass absolute inset-x-6 top-6 z-20 flex items-center gap-3 rounded-full py-2 pr-3 pl-3 sm:pl-4">
      <img
        src={logoMark}
        alt=""
        className="us-float h-9 w-auto shrink-0 sm:h-12"
        data-testid="logo-mark"
      />
      <div className="min-w-0 flex-1">
        <h1 className="us-brand-text w-fit max-w-full truncate text-lg leading-tight font-bold tracking-tight sm:text-2xl">
          UnknownSecret
        </h1>
        <p className="hidden truncate text-xs text-muted sm:block">{t("app_subtitle")}</p>
      </div>
      <div className="flex items-center gap-0.5 sm:gap-1">
        <LangSwitch />
        <IconButton
          icon={THEME_ICON[choice]}
          label={`${t("theme_label")} : ${t(`theme_${choice}`)}`}
          data-testid="theme-toggle"
          onClick={cycle}
        />
        <IconButton
          icon="command"
          label={`${t("palette_open")} (Ctrl+K)`}
          className="hidden sm:flex"
          data-testid="palette-open"
          onClick={() => useOverlays.getState().setPalette(true)}
        />
        <Menu />
      </div>
    </header>
  );
}
