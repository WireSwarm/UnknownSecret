// Rôle : carte des préréglages (parité P23 à P26) : « Configurations personnalisées » (importer, exporter, effacer à triple confirmation, sauvegarder, pastilles, suppression par Shift ou par bouton) puis « Configurations par défaut » (Basic, Extended, Full), import en conflit et glisser-déposer sur toute la page.
// Contrainte : toute la logique vient de `src/core/presets.ts` et du magasin ; le préréglage actif est détecté par `findActivePresetId` (rien n'est allumé au premier lancement, Q6).
import { type ChangeEvent, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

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
import { Button } from "../kit/button";
import { GlassCard } from "../kit/glass-card";
import { IconButton } from "../kit/icon-button";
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
    <GlassCard id="presets-glass-card" className="flex flex-col gap-6 p-6">
      <h2 className="sr-only">{t("slot_presets")}</h2>

      <section aria-labelledby="custom-configs-title" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 id="custom-configs-title" className="flex items-center gap-2 text-lg font-bold">
            <span className="text-accent">
              <Icon name="save" size={18} />
            </span>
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
            <IconButton
              icon="import"
              label={t("import_presets_title")}
              size={16}
              className="h-8 w-10 rounded-full bg-fill hover:bg-fill-strong"
              onClick={() => fileInput.current?.click()}
            />
            <IconButton
              icon="export"
              label={t("export_presets_title")}
              size={16}
              disabled={presets.length === 0}
              className="h-8 w-10 rounded-full bg-fill hover:bg-fill-strong"
              onClick={() => downloadText(EXPORT_FILENAME, exportPresets(presets), EXPORT_MIME)}
            />
            {presets.length > 0 && (
              <Button
                variant="soft"
                data-testid="preset-clear"
                data-level={clearLevel}
                className={`h-8 px-3 text-xs ${clearLevel > 0 ? "text-danger-ink! ring-1 ring-danger/50" : ""}`}
                onClick={() => clearRef.current?.press()}
              >
                {clearLabel}
              </Button>
            )}
          </div>
        </div>

        {creating && (
          <div className="us-enter flex w-full items-center gap-2">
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
              className="us-focus h-10 flex-1 rounded-full border border-hair bg-fill px-4 text-sm text-ink placeholder:text-muted"
            />
            <IconButton
              icon="check"
              label={t("confirm_save")}
              size={20}
              className="size-10 text-muted! hover:text-ok!"
              onClick={submitName}
            />
            <IconButton
              icon="trash"
              label={t("cancel_save")}
              size={18}
              className="size-10 text-danger-ink!"
              onClick={() => {
                setCreating(false);
                setName("");
              }}
            />
          </div>
        )}

        <div className="flex flex-wrap items-center gap-6 p-1" data-testid="user-presets">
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
              className="us-focus flex h-10 cursor-pointer items-center gap-2 rounded-lg border border-hair bg-fill px-4 text-muted transition-colors hover:text-ink"
            >
              <Icon name="plus" size={16} />
              <span className="text-xs font-semibold tracking-wider uppercase">
                {t("save_current")}
              </span>
            </button>
          )}
        </div>

        {presets.length > 0 && (
          <p
            data-testid="shift-hint"
            className={`mt-2 text-xs text-muted transition-opacity ${shift ? "invisible opacity-0" : "opacity-70"}`}
          >
            {t("hold_shift_pre")}
            <kbd className="rounded bg-fill px-1.5 py-0.5 font-sans text-2xs">Shift</kbd>
            {t("hold_shift_post")}
          </p>
        )}
      </section>

      <section aria-labelledby="default-configs-title" className="flex flex-col gap-4">
        <h3 id="default-configs-title" className="flex items-center gap-2 text-lg font-bold">
          <span className="text-accent">
            <Icon name="settings" size={18} />
          </span>
          {t("default_configurations")}
        </h3>
        <div className="flex flex-wrap items-center gap-6 p-1" data-testid="default-presets">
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

      {dragging &&
        // Portail : le verre (`backdrop-filter`) de la carte retiendrait une surcouche fixe dans ses bords.
        createPortal(
          <div
            data-testid="preset-drop-overlay"
            className="pointer-events-none fixed inset-0 z-40 grid place-items-center bg-surface/80 p-4 backdrop-blur-lg"
          >
            <div className="net-glass flex max-w-sm flex-col items-center gap-2 rounded-3xl border-2 border-dashed border-accent px-10 py-8 text-center text-accent">
              <Icon name="import" size={32} />
              <span className="text-base font-semibold">{t("drop_json_import")}</span>
              <span className="text-xs text-muted">{t("presets_added_to_list")}</span>
            </div>
          </div>,
          document.body,
        )}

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
