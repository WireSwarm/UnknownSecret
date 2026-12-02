// Rôle : dialogue « Préréglages en double » : doublons listés en jaune, compte des nouveaux, Écraser ou Ignorer les doublons ; croix, Échap et clic sur le fond annulent.
// Contrainte : `<dialog>` du kit ; `onResolve` reçoit `cancel` à toute fermeture sans choix.
import type { ImportPlan, ImportResolution } from "@/core";
import { useT } from "../i18n";
import { Icon } from "../icons";
import { Button } from "../kit/button";
import { Modal } from "../kit/modal";

export function ImportConflictDialog(props: {
  plan: Extract<ImportPlan, { kind: "conflict" }>;
  open: boolean;
  onResolve: (resolution: ImportResolution) => void;
}) {
  const t = useT();
  const { plan } = props;
  return (
    <Modal
      title={t("duplicate_presets_title")}
      open={props.open}
      onClose={() => props.onResolve("cancel")}
      widthClass="max-w-md"
    >
      <div className="mb-3 flex items-center gap-3 text-warn">
        <Icon name="alert" size={24} />
        <p className="text-sm text-muted">{t("duplicate_presets_exist")}</p>
      </div>
      <ul
        data-testid="import-conflict-list"
        className="mb-4 max-h-32 overflow-y-auto rounded-lg bg-fill p-3"
      >
        {plan.duplicates.map((p) => (
          <li
            key={p.id}
            className="flex items-center gap-2 px-2 py-1 text-sm font-medium text-warn"
          >
            <span aria-hidden="true" className="opacity-60">
              •
            </span>
            {p.name}
          </li>
        ))}
      </ul>
      {plan.newOnly.length > 0 && (
        <p data-testid="import-new-count" className="mb-4 text-xs text-muted">
          {t("new_presets_added_n", plan.newOnly.length)}
        </p>
      )}
      <div className="flex gap-3">
        <Button variant="primary" className="flex-1" onClick={() => props.onResolve("overwrite")}>
          {t("overwrite")}
        </Button>
        <Button variant="ghost" className="flex-1" onClick={() => props.onResolve("skip")}>
          {t("skip_duplicates")}
        </Button>
      </div>
    </Modal>
  );
}
