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
import { askConfirm } from "../kit/confirm";
import { copyText } from "../kit/copy";
import { GlassCard } from "../kit/glass-card";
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
      className="us-focus fid-hist-edit"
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
    <div className="flex h-full flex-col gap-4" id="history-panel" data-testid="history-panel">
      <div className="flex items-center justify-between" id="history-header">
        <div className="flex items-center gap-2">
          <h2 id="history-title" className="fid-hist-title">
            {t("history_title")}
          </h2>
          {history.length > 0 && (
            <button
              type="button"
              aria-label={allVisible ? t("hide_all") : t("show_all")}
              title={allVisible ? t("hide_all") : t("show_all")}
              data-testid="history-toggle-all"
              className="us-icon-btn us-focus fid-hist-btn"
              onClick={() => setVisible(toggleAllVisible(history, visible))}
            >
              <Icon name={allVisible ? "eye-off" : "eye"} size={16} />
            </button>
          )}
        </div>
        {history.length > 0 && (
          <button
            type="button"
            id="clear-history-btn"
            data-testid="history-clear"
            className="us-btn us-btn-ghost us-focus leading-4"
            onClick={() => void confirmClear()}
          >
            {t("clear_history")}
          </button>
        )}
      </div>

      <div className="fid-hist-scroll" id="history-scroll-wrapper">
        <div className="flex flex-col gap-4" id="history-items-container">
          {/* Séparateur d'origine : le soulèvement du premier élément ne doit pas être rogné. */}
          <div className="fid-hist-spacer" />
          {history.length === 0 && (
            <p data-testid="history-empty" id="history-empty-msg" className="fid-hist-empty">
              {t("no_history")}
              <br />
              <span className="fid-hist-empty-sub">{t("no_history_sub")}</span>
            </p>
          )}
          {sorted.map((item) => {
            const shown = visible.has(item.id);
            const time = new Date(item.timestamp).toLocaleTimeString();
            const rename = (
              <button
                type="button"
                aria-label={t("history_rename_entry")}
                title={t("history_rename_entry")}
                data-testid="history-rename"
                data-tone="primary"
                className="us-icon-btn us-focus fid-hist-btn"
                onClick={(e) => {
                  e.stopPropagation();
                  setEditingId(item.id);
                }}
              >
                <Icon name="pencil" size={10} />
              </button>
            );
            return (
              <GlassCard
                key={item.id}
                as="div"
                data-testid="history-item"
                data-favorite={item.favorite}
                id={`history-item-${item.id}`}
                className="fid-hist-item flex items-center justify-between p-3 leading-[normal]"
                onClick={() => void copyEntry(item.password)}
              >
                {editingId === item.id ? (
                  <EntryName entry={item} onRename={(name) => finishRename(item.id, name)} />
                ) : (
                  <>
                    <div className="min-w-0 flex-1 overflow-hidden">
                      <div className="flex flex-col">
                        <div className="fid-hist-meta">
                          {item.favorite && (
                            <Icon
                              name="star"
                              size={12}
                              filled
                              className="fid-hist-fav-icon"
                              testId="history-fav-icon"
                            />
                          )}
                          <div className="flex w-full items-center gap-2">
                            {item.name ? (
                              <>
                                <span data-testid="history-name" className="fid-hist-name">
                                  {item.name}
                                </span>
                                <div className="flex items-center gap-1">
                                  <span data-testid="history-time" className="fid-hist-time-named">
                                    {time}
                                  </span>
                                  {rename}
                                </div>
                              </>
                            ) : (
                              <>
                                <span data-testid="history-time" className="fid-hist-time">
                                  {time}
                                </span>
                                {rename}
                              </>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label={t("copy")}
                          title={shown ? undefined : t("history_reveal_hint")}
                          data-testid="history-password"
                          className="us-focus fid-hist-pwd"
                        >
                          {shown ? item.password : MASK}
                        </button>
                      </div>
                    </div>
                    {/* biome-ignore lint/a11y/noStaticElementInteractions: simple enveloppe qui garde les clics des boutons loin du clic de carte. */}
                    {/* biome-ignore lint/a11y/useKeyWithClickEvents: idem, les boutons enfants portent le clavier. */}
                    <div className="flex gap-1" onClick={(e) => e.stopPropagation()}>
                      <button
                        type="button"
                        aria-label={t("history_toggle_reveal")}
                        title={t("history_toggle_reveal")}
                        aria-pressed={shown}
                        data-testid="history-eye"
                        className="us-icon-btn us-focus fid-hist-btn"
                        onClick={() => setVisible(toggleVisible(visible, item.id))}
                      >
                        <Icon name={shown ? "eye-off" : "eye"} size={16} />
                      </button>
                      <button
                        type="button"
                        aria-label={t("history_toggle_favorite")}
                        title={t("history_toggle_favorite")}
                        aria-pressed={item.favorite}
                        data-testid="history-star"
                        data-tone="secondary"
                        className="us-icon-btn us-focus fid-hist-btn"
                        onClick={() => toggleFavorite(item.id)}
                      >
                        <Icon
                          name="star"
                          size={18}
                          filled={item.favorite}
                          className={item.favorite ? "fid-hist-fav-icon" : ""}
                        />
                      </button>
                      <button
                        type="button"
                        aria-label={t("history_delete_entry")}
                        title={t("history_delete_entry")}
                        data-testid="history-delete"
                        className="us-icon-btn us-focus fid-hist-btn fid-hist-del"
                        onClick={() => deleteEntry(item.id)}
                      >
                        <Icon name="trash" size={18} />
                      </button>
                    </div>
                  </>
                )}
              </GlassCard>
            );
          })}
        </div>
      </div>
    </div>
  );
}
