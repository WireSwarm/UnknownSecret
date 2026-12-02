// Rôle : dialogue « Préréglages en double » : doublons listés en jaune, compte des nouveaux, Écraser ou Ignorer les doublons ; croix, Échap et clic sur le fond annulent.
// Contrainte : `<dialog>` natif (focus piégé, Échap) mis aux dimensions de `GeneratorPanel.jsx` l.797-905 ; `onResolve` reçoit `cancel` à toute fermeture sans choix.
import { useRef } from "react";

import type { ImportPlan, ImportResolution } from "@/core";
import { useT } from "../i18n";
import { Icon } from "../icons";
import { useDialogOpen } from "../kit/modal";

export function ImportConflictDialog(props: {
  plan: Extract<ImportPlan, { kind: "conflict" }>;
  open: boolean;
  onResolve: (resolution: ImportResolution) => void;
}) {
  const t = useT();
  const { plan } = props;
  const ref = useRef<HTMLDialogElement>(null);
  useDialogOpen(ref, props.open);
  const cancel = () => props.onResolve("cancel");
  return (
    // biome-ignore lint/a11y/useKeyWithClickEvents: le clic sur le fond double Échap, que le <dialog> natif gère déjà au clavier.
    <dialog
      ref={ref}
      id="import-conflict-modal"
      aria-label={t("duplicate_presets_title")}
      onClose={cancel}
      onClick={(e) => {
        if (e.target === e.currentTarget) cancel();
      }}
      className="fid-dlg"
    >
      <div className="fid-dlg-head">
        <Icon name="alert" size={24} className="fid-dlg-warn" />
        <h3>{t("duplicate_presets_title")}</h3>
        <button
          type="button"
          aria-label={t("about_close")}
          className="us-focus fid-dlg-close"
          onClick={cancel}
        >
          <Icon name="close" size={18} />
        </button>
      </div>
      <p className="fid-dlg-text">{t("duplicate_presets_exist")}</p>
      <ul data-testid="import-conflict-list" id="import-conflict-list" className="fid-dlg-list">
        {plan.duplicates.map((p) => (
          <li key={p.id}>
            <span aria-hidden="true" className="opacity-60">
              •
            </span>
            <span className="font-medium">{p.name}</span>
          </li>
        ))}
      </ul>
      {plan.newOnly.length > 0 && (
        <p data-testid="import-new-count" className="fid-dlg-new">
          {t("new_presets_added_n", plan.newOnly.length)}
        </p>
      )}
      <div className="flex gap-3">
        <button
          type="button"
          id="import-overwrite-btn"
          className="us-btn us-btn-primary us-focus flex-1"
          onClick={() => props.onResolve("overwrite")}
        >
          {t("overwrite")}
        </button>
        <button
          type="button"
          id="import-skip-btn"
          className="us-btn us-btn-ghost us-focus flex-1"
          onClick={() => props.onResolve("skip")}
        >
          {t("skip_duplicates")}
        </button>
      </div>
    </dialog>
  );
}
