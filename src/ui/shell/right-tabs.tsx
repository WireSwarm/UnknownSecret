// Rôle : colonne de droite à onglets « Configuration » et « Historique » (pastille du nombre d'entrées) ; les deux panneaux restent montés, l'inactif est masqué.
// Contrainte : `role="tablist"` accessible au clavier (flèches, Début, Fin ; tabulation roulante) ; l'onglet actif vit dans le magasin (palette et raccourcis le changent).
import { type KeyboardEvent, useRef } from "react";
import { ConfigPanel } from "../config/config-panel";
import { HistoryPanel } from "../history/history-panel";
import { useT } from "../i18n";
import { Icon } from "../icons";
import { Capsule } from "../kit/button";
import { TABS, type Tab, useApp } from "../store";

export function RightTabs() {
  const t = useT();
  const tab = useApp((s) => s.tab);
  const setTab = useApp((s) => s.setTab);
  const count = useApp((s) => s.history.length);
  const refs = useRef<Partial<Record<Tab, HTMLButtonElement | null>>>({});

  const move = (e: KeyboardEvent, from: Tab) => {
    const i = TABS.indexOf(from);
    const next =
      e.key === "ArrowRight"
        ? TABS[(i + 1) % TABS.length]
        : e.key === "ArrowLeft"
          ? TABS[(i - 1 + TABS.length) % TABS.length]
          : e.key === "Home"
            ? TABS[0]
            : e.key === "End"
              ? TABS[TABS.length - 1]
              : undefined;
    if (!next) return;
    e.preventDefault();
    setTab(next);
    refs.current[next]?.focus();
  };

  const tabs = [
    { id: "config" as const, icon: "settings" as const, label: t("tab_config") },
    { id: "history" as const, icon: "clock" as const, label: t("tab_history") },
  ];

  return (
    <aside className="flex min-h-[32rem] flex-col gap-2 wide:max-h-[calc(100dvh-9rem)]">
      <div
        role="tablist"
        aria-label={t("right_panel_label")}
        className="flex shrink-0 gap-1.5 px-1"
      >
        {tabs.map((x) => (
          <button
            key={x.id}
            ref={(el) => {
              refs.current[x.id] = el;
            }}
            type="button"
            role="tab"
            id={`tab-${x.id}`}
            aria-selected={tab === x.id}
            aria-controls={`panel-${x.id}`}
            tabIndex={tab === x.id ? 0 : -1}
            data-testid={`tab-${x.id}`}
            onClick={() => setTab(x.id)}
            onKeyDown={(e) => move(e, x.id)}
            className={`us-focus flex h-9 items-center gap-2 rounded-full px-4 text-sm font-medium transition-colors ${tab === x.id ? "bg-accent text-accent-ink" : "bg-fill text-ink hover:bg-fill-strong"}`}
          >
            <Icon name={x.icon} size={14} />
            {x.label}
            {x.id === "history" && count > 0 && (
              <Capsule tone={tab === x.id ? "onAccent" : "strong"}>
                <span data-testid="history-badge">{count}</span>
              </Capsule>
            )}
          </button>
        ))}
      </div>
      <div className="net-glass min-h-0 flex-1 overflow-hidden rounded-3xl">
        <div
          role="tabpanel"
          id="panel-config"
          aria-labelledby="tab-config"
          hidden={tab !== "config"}
          className="h-full overflow-y-auto"
        >
          <ConfigPanel />
        </div>
        <div
          role="tabpanel"
          id="panel-history"
          aria-labelledby="tab-history"
          hidden={tab !== "history"}
          className="h-full overflow-y-auto"
        >
          <HistoryPanel />
        </div>
      </div>
    </aside>
  );
}
