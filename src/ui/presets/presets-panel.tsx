// Rôle : carte des préréglages (parité P23 à P26) : « Configurations personnalisées » (importer, exporter, effacer à triple confirmation, sauvegarder, pastilles, suppression par Shift ou par bouton) puis « Configurations par défaut » (Basic, Extended, Full), import en conflit et glisser-déposer sur toute la page.
// Contrainte : toute la logique vient de `src/core/presets.ts` et du magasin ; le préréglage actif est détecté par `findActivePresetId` (rien n'est allumé au premier lancement, Q6).
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";

import {
  DEFAULT_PRESETS,
  EXPORT_FILENAME,
  EXPORT_MIME,
  exportPresets,
  findActivePresetId,
  type ImportPlan,
  type ImportResolution,
  type Preset,
  resolveImport,
} from "@/core";
import { useT } from "../i18n";
import { Icon } from "../icons";
import { GlassCard } from "../kit/glass-card";
import { toast } from "../kit/toast";
import { useApp } from "../store";
import { type ClearLevel, createClearConfirm } from "./clear-confirm";
import { downloadText } from "./download";
import { ImportConflictDialog } from "./import-conflict-dialog";
import { runImport } from "./import-flow";
import { PresetChip } from "./preset-chip";
import { useDropImport } from "./use-drop-import";
import { useShiftHeld } from "./use-shift";

type Conflict = Extract<ImportPlan, { kind: "conflict" }>;

export function PresetsPanel() {
  const t = useT();
  const presets = useApp((s) => s.presets);
  const config = useApp((s) => s.config);
  const activeSet = useApp((s) => s.activeSet);
  const loadPreset = useApp((s) => s.loadPreset);
  const removePreset = useApp((s) => s.removePreset);
  const setPresets = useApp((s) => s.setPresets);
  const savePreset = useApp((s) => s.savePreset);

  const shift = useShiftHeld();
  const activeId = useMemo(
    () => findActivePresetId(DEFAULT_PRESETS, presets, config, activeSet),
    [presets, config, activeSet],
  );

  // Sauvegarde : champ de nom.
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const submitName = () => {
    if (!name.trim()) return;
    savePreset(name);
    setName("");
    setCreating(false);
  };

  // Effacer : triple confirmation.
  const [clearLevel, setClearLevel] = useState<ClearLevel>(0);
  const clearRef = useRef<ReturnType<typeof createClearConfirm> | null>(null);
  useEffect(() => {
    const c = createClearConfirm({
      onLevel: setClearLevel,
      onClear: () => useApp.getState().setPresets([]),
    });
    clearRef.current = c;
    return c.dispose;
  }, []);
  const clearLabel = clearLevel === 1 ? t("sure") : clearLevel === 2 ? t("really") : t("clear");

  // Import : fichier choisi ou déposé, puis conflit éventuel.
  // `key` change à chaque conflit : le dialogue est remonté, donc rouvert même si l'événement `close` du précédent n'est pas encore arrivé.
  const [conflict, setConflict] = useState<{ plan: Conflict; key: number } | null>(null);
  const conflictRef = useRef<{ plan: Conflict; key: number } | null>(null);
  const lastConflict = useRef<{ plan: Conflict; key: number } | null>(null);
  const conflictSeq = useRef(0);
  if (conflict) lastConflict.current = conflict;
  const fileInput = useRef<HTMLInputElement>(null);

  const importFile = async (file: File) => {
    const outcome = runImport(await file.text(), useApp.getState().presets);
    if (outcome.kind === "error") {
      toast(t("import_failed"), { tone: "error" });
    } else if (outcome.kind === "added") {
      setPresets(outcome.presets);
    } else {
      const next = { plan: outcome.plan, key: ++conflictSeq.current };
      conflictRef.current = next;
      setConflict(next);
    }
  };
  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (file) void importFile(file);
  };
  const dragging = useDropImport((file) => void importFile(file));

  // Le `close` du <dialog> arrive parfois bien après la fermeture (mesuré : 100 ms) : une réponse portant la clé d'un
  // dialogue déjà résolu ou remplacé est ignorée, elle n'annule pas l'import suivant.
  const resolveConflict = (resolution: ImportResolution, key: number) => {
    const current = conflictRef.current;
    if (!current || current.key !== key) return;
    conflictRef.current = null;
    setConflict(null);
    setPresets(resolveImport(useApp.getState().presets, current.plan, resolution));
  };

  const shownConflict = conflict ?? lastConflict.current;

  const apply = (p: Preset) => loadPreset(p);

  return (
    <GlassCard id="presets-glass-card" className="mt-4 flex flex-col gap-6 p-6 leading-[normal]">
      <h2 className="sr-only">{t("slot_presets")}</h2>

      <section
        id="presets-section"
        aria-labelledby="custom-configs-title"
        className="relative flex flex-col gap-4"
      >
        {dragging && (
          <div data-testid="preset-drop-overlay" id="preset-drop-overlay" className="fid-drop">
            <div id="preset-drop-content" className="fid-drop-content">
              <Icon name="import" size={32} className="opacity-80" />
              <span className="fid-drop-title">{t("drop_json_import")}</span>
              <span className="fid-drop-sub">{t("presets_added_to_list")}</span>
            </div>
          </div>
        )}
        {/* L'origine ne passe jamais à la ligne ; avec des préréglages (trois boutons) elle élargit la carte à 450 px sous 390 px
            de large et fait déborder la page : dans ce seul cas, les boutons passent sous le titre. */}
        <div
          className={`flex items-center justify-between ${presets.length > 0 ? "flex-wrap gap-y-2" : ""}`}
        >
          <h3 id="custom-configs-title" className="fid-h3">
            <Icon name="save" size={18} className="text-accent" />
            {t("custom_configurations")}
          </h3>
          <div className="flex items-center gap-2">
            <input
              ref={fileInput}
              type="file"
              accept="application/json"
              tabIndex={-1}
              aria-hidden="true"
              data-testid="preset-import-input"
              onChange={onPick}
              className="hidden"
            />
            <button
              type="button"
              title={t("import_presets_title")}
              aria-label={t("import_presets_title")}
              className="us-btn us-btn-ghost us-focus leading-4 hover:text-accent!"
              onClick={() => fileInput.current?.click()}
            >
              <Icon name="import" size={14} />
            </button>
            <button
              type="button"
              title={t("export_presets_title")}
              aria-label={t("export_presets_title")}
              disabled={presets.length === 0}
              className="us-btn us-btn-ghost us-focus leading-4 hover:text-accent! disabled:cursor-default!"
              onClick={() => downloadText(EXPORT_FILENAME, exportPresets(presets), EXPORT_MIME)}
            >
              <Icon name="export" size={14} />
            </button>
            {presets.length > 0 && (
              <button
                type="button"
                data-testid="preset-clear"
                data-level={clearLevel}
                className={`us-btn us-btn-ghost us-focus leading-4 ${clearLevel > 0 ? "text-danger-ink! border-danger/50!" : ""}`}
                onClick={() => clearRef.current?.press()}
              >
                {clearLabel}
              </button>
            )}
          </div>
        </div>

        {creating && (
          <div className="fid-name-row">
            <div className="relative flex-1">
              <input
                // biome-ignore lint/a11y/noAutofocus: le champ n'apparaît qu'après le clic sur « Sauvegarder », comme à l'origine.
                autoFocus
                value={name}
                placeholder={t("preset_name_placeholder")}
                aria-label={t("preset_name_placeholder")}
                onChange={(e) => setName(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") submitName();
                }}
                className="us-focus fid-name-input"
              />
            </div>
            <button
              type="button"
              title={t("confirm_save")}
              aria-label={t("confirm_save")}
              className="us-icon-btn us-focus fid-confirm-save"
              onClick={submitName}
            >
              <Icon name="check" size={24} />
            </button>
            <button
              type="button"
              title={t("cancel_save")}
              aria-label={t("cancel_save")}
              className="us-icon-btn us-focus fid-cancel-save"
              onClick={() => {
                setCreating(false);
                setName("");
              }}
            >
              <Icon name="trash" size={18} />
            </button>
          </div>
        )}

        <div className="fid-chips" data-testid="user-presets">
          {presets.map((p) => (
            <PresetChip
              key={p.id}
              testId="preset-user"
              name={p.name}
              active={activeId === p.id}
              shift={shift}
              onApply={() => apply(p)}
              onDelete={() => removePreset(p.id)}
              deleteLabel={`${t("delete_preset_title")} ${p.name}`}
            />
          ))}
          {!creating && (
            <button
              type="button"
              onClick={() => setCreating(true)}
              className="us-focus fid-save-btn"
            >
              <Icon name="plus" size={16} />
              <span className="fid-save-label">{t("save_current")}</span>
            </button>
          )}
        </div>

        {presets.length > 0 && (
          <p data-testid="shift-hint" className="fid-hint" data-shift={shift || undefined}>
            {t("hold_shift_pre")}
            <kbd className="fid-kbd">Shift</kbd>
            {t("hold_shift_post")}
          </p>
        )}
      </section>

      <section
        id="default-presets-section"
        aria-labelledby="default-configs-title"
        className="flex flex-col gap-4"
      >
        <h3 id="default-configs-title" className="fid-h3">
          <Icon name="sliders" size={18} className="text-accent" />
          {t("default_configurations")}
        </h3>
        <div id="default-presets-list" className="fid-chips" data-testid="default-presets">
          {DEFAULT_PRESETS.map((p) => (
            <PresetChip
              key={p.id}
              testId="preset-default"
              name={p.name}
              active={activeId === p.id}
              onApply={() => apply(p)}
            />
          ))}
        </div>
      </section>

      {shownConflict && (
        <ImportConflictDialog
          key={shownConflict.key}
          plan={shownConflict.plan}
          open={conflict !== null}
          onResolve={(resolution) => resolveConflict(resolution, shownConflict.key)}
        />
      )}
    </GlassCard>
  );
}
