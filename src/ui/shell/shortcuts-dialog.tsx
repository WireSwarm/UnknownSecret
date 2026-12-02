// Rôle : dialogue d'aide des raccourcis clavier (touche `?`), rangés par groupe depuis la table pure de `shortcuts.ts`.

import { useT } from "../i18n";
import { Modal } from "../kit/modal";
import { keysLabel, SHORTCUTS, type ShortcutGroup } from "../shortcuts";
import { useOverlays } from "./overlays";

const GROUPS: readonly {
  group: ShortcutGroup;
  title: "help_group_general" | "palette_group_action";
}[] = [
  { group: "general", title: "help_group_general" },
  { group: "password", title: "palette_group_action" },
];

export function ShortcutsDialog() {
  const open = useOverlays((s) => s.help);
  const t = useT();
  return (
    <Modal
      title={t("help_title")}
      open={open}
      onClose={() => useOverlays.getState().setHelp(false)}
      widthClass="max-w-xl"
    >
      <div className="grid gap-x-6 gap-y-4 sm:grid-cols-2">
        {GROUPS.map((g) => (
          <section key={g.group} aria-label={t(g.title)}>
            <h3 className="mb-1 text-2xs font-semibold uppercase tracking-wider text-muted">
              {t(g.title)}
            </h3>
            <dl className="space-y-1.5 text-xs">
              {SHORTCUTS.filter((s) => s.group === g.group).map((s) => (
                <div key={s.id} className="grid grid-cols-[5.5rem_1fr] items-center gap-2">
                  <dt>
                    <kbd className="rounded-md bg-fill px-1.5 py-0.5 text-2xs">{keysLabel(s)}</kbd>
                  </dt>
                  <dd className="text-muted">{t(s.label)}</dd>
                </div>
              ))}
            </dl>
          </section>
        ))}
      </div>
      <p className="mt-4 text-2xs text-muted">{t("help_not_in_field")}</p>
    </Modal>
  );
}
