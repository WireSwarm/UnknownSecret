// Rôle : dialogue « À propos » (réactivé, défaut Q3) : version du paquet, description d'origine et étiquettes de stack d'origine.
// Contrainte : la version vient de `__APP_VERSION__` (package.json), le texte de la clé `about_desc` ; les étiquettes sont celles de l'ancien outil.

import { useT } from "../i18n";
import { Capsule } from "../kit/button";
import { Modal } from "../kit/modal";
import { useOverlays } from "./overlays";

const STACK = ["React", "Vite", "zxcvbn", "Web Crypto API"] as const;

export function About() {
  const open = useOverlays((s) => s.about);
  const t = useT();
  return (
    <Modal
      title={t("about_title")}
      open={open}
      onClose={() => useOverlays.getState().setAbout(false)}
      widthClass="max-w-md"
    >
      <p className="text-xs font-medium text-muted" data-testid="about-version">
        Version {__APP_VERSION__}
      </p>
      <p className="mt-3 text-sm leading-relaxed">{t("about_desc")}</p>
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <span className="text-2xs font-semibold uppercase tracking-wider text-muted">Stack</span>
        {STACK.map((name) => (
          <Capsule key={name}>{name}</Capsule>
        ))}
      </div>
    </Modal>
  );
}
