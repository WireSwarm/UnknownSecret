// Rôle : panneau « Historique » (parité P39) : entrées triées favoris puis récents, copie au clic, œil par entrée et global, favori, renommage, suppression, Effacer (garde les favoris, confirmation du kit), message vide.
// Contrainte : toute la logique vient de `src/core/history.ts` et du magasin ; chaque bouton-icône a un libellé ; couleurs par tokens ; la visibilité des mots de passe est un état local, perdu au rechargement.
import { useState } from "react";

import {
  areAllVisible,
  type HistoryEntry,
  sortHistory,
  toggleAllVisible,
  toggleVisible,
} from "@/core";
import { useT } from "../i18n";
import { Icon } from "../icons";
import { Button } from "../kit/button";
import { askConfirm } from "../kit/confirm";
import { copyText } from "../kit/copy";
import { GlassCard } from "../kit/glass-card";
import { IconButton } from "../kit/icon-button";
import { toast } from "../kit/toast";
import { useApp } from "../store";

/** Masque d'origine : 16 puces, quelle que soit la longueur du mot de passe. */
const MASK = "•".repeat(16);

function EntryName(props: { entry: HistoryEntry; onRename: (name: string) => void }) {
  const t = useT();
  const { entry } = props;
  return (
    <input
      // biome-ignore lint/a11y/noAutofocus: le champ n'apparaît qu'après le clic sur le crayon, comme à l'origine.
      autoFocus
      defaultValue={entry.name}
      aria-label={t("history_rename_entry")}
      placeholder={t("name_placeholder")}
      data-testid="history-rename-input"
      className="us-focus h-10 w-full rounded-lg bg-transparent px-1 text-sm font-semibold text-accent placeholder:text-muted"
      onClick={(e) => e.stopPropagation()}
      onKeyDown={(e) => {
        if (e.key === "Enter") e.currentTarget.blur();
        else if (e.key === "Escape") {
          e.currentTarget.dataset.cancel = "1";
          e.currentTarget.blur();
        }
      }}
      onBlur={(e) => {
        if (e.currentTarget.dataset.cancel === "1") props.onRename(entry.name);
        else props.onRename(e.currentTarget.value);
      }}
    />
  );
}

export function HistoryPanel() {
  const t = useT();
  const history = useApp((s) => s.history);
  const toggleFavorite = useApp((s) => s.toggleFavorite);
  const renameEntry = useApp((s) => s.renameEntry);
  const deleteEntry = useApp((s) => s.deleteEntry);
  const clearHistory = useApp((s) => s.clearHistory);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [visible, setVisible] = useState<ReadonlySet<string>>(new Set());

  const sorted = sortHistory(history);
  const allVisible = areAllVisible(history, visible);

  const copyEntry = async (password: string) => {
    if (await copyText(password)) toast(t("copied_clipboard"));
    else toast(t("copy_failed"), { tone: "error" });
  };

  const finishRename = (id: string, name: string) => {
    renameEntry(id, name);
    setEditingId(null);
  };

  const confirmClear = async () => {
    const ok = await askConfirm({
      title: t("history_title"),
      message: t("clear_history_confirm"),
      confirmLabel: t("clear_history"),
      tone: "danger",
    });
    if (ok) clearHistory();
  };

  return (
    <div className="flex flex-col gap-4 p-4" data-testid="history-panel">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <h2 className="text-xl font-bold">{t("history_title")}</h2>
          {history.length > 0 && (
            <IconButton
              icon={allVisible ? "eye-off" : "eye"}
              label={allVisible ? t("hide_all") : t("show_all")}
              size={16}
              data-testid="history-toggle-all"
              className="text-muted! hover:text-ink!"
              onClick={() => setVisible(toggleAllVisible(history, visible))}
            />
          )}
        </div>
        {history.length > 0 && (
          <Button
            variant="soft"
            data-testid="history-clear"
            className="h-8 px-3 text-xs"
            onClick={() => void confirmClear()}
          >
            {t("clear_history")}
          </Button>
        )}
      </div>

      <div className="flex flex-col gap-4 pb-4">
        {history.length === 0 && (
          <p data-testid="history-empty" className="py-8 text-center text-muted">
            {t("no_history")}
            <br />
            <span className="text-xs">{t("no_history_sub")}</span>
          </p>
        )}
        {sorted.map((item) => {
          const shown = visible.has(item.id);
          const time = new Date(item.timestamp).toLocaleTimeString();
          return (
            <GlassCard
              key={item.id}
              as="div"
              data-testid="history-item"
              data-favorite={item.favorite}
              className="group flex cursor-pointer items-center justify-between gap-2 p-3"
              onClick={() => void copyEntry(item.password)}
            >
              {editingId === item.id ? (
                <EntryName entry={item} onRename={(name) => finishRename(item.id, name)} />
              ) : (
                <>
                  <div className="flex min-w-0 flex-1 flex-col gap-1">
                    <div className="flex items-center gap-2">
                      {item.favorite && (
                        <span className="text-fav" data-testid="history-fav-icon">
                          <Icon name="star" size={12} filled />
                        </span>
                      )}
                      {item.name && (
                        <span
                          data-testid="history-name"
                          className="truncate text-xs font-semibold text-accent"
                        >
                          {item.name}
                        </span>
                      )}
                      <span
                        data-testid="history-time"
                        className={`whitespace-nowrap text-muted ${item.name ? "ml-auto text-2xs" : "text-xs"}`}
                      >
                        {time}
                      </span>
                      <IconButton
                        icon="pencil"
                        label={t("history_rename_entry")}
                        size={12}
                        data-testid="history-rename"
                        className="size-5 text-muted! hover:text-ink!"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditingId(item.id);
                        }}
                      />
                    </div>
                    <button
                      type="button"
                      aria-label={t("copy")}
                      title={shown ? undefined : t("history_reveal_hint")}
                      data-testid="history-password"
                      className="us-focus block cursor-pointer truncate rounded text-left font-secret text-sm"
                    >
                      {shown ? item.password : MASK}
                    </button>
                  </div>
                  {/* biome-ignore lint/a11y/noStaticElementInteractions: simple enveloppe qui garde les clics des boutons loin du clic de carte. */}
                  {/* biome-ignore lint/a11y/useKeyWithClickEvents: idem, les boutons enfants portent le clavier. */}
                  <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                    <IconButton
                      icon={shown ? "eye-off" : "eye"}
                      label={t("history_toggle_reveal")}
                      pressed={shown}
                      data-testid="history-eye"
                      className="text-muted!"
                      onClick={() => setVisible(toggleVisible(visible, item.id))}
                    />
                    <IconButton
                      icon="star"
                      filled={item.favorite}
                      label={t("history_toggle_favorite")}
                      aria-pressed={item.favorite}
                      data-testid="history-star"
                      className={item.favorite ? "text-fav!" : "text-muted!"}
                      onClick={() => toggleFavorite(item.id)}
                    />
                    <IconButton
                      icon="trash"
                      label={t("history_delete_entry")}
                      data-testid="history-delete"
                      className="text-danger-ink/70! hover:text-danger-ink!"
                      onClick={() => deleteEntry(item.id)}
                    />
                  </div>
                </>
              )}
            </GlassCard>
          );
        })}
      </div>
    </div>
  );
}
