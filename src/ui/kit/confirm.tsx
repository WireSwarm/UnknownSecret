// Rôle : dialogue de confirmation (`<dialog>`) et sa file : `askConfirm()` rend une promesse (vrai = confirmé), `ConfirmHost` l'affiche une fois pour toute la coquille.
// Contrainte : Échap, croix et clic sur le fond = refus ; une demande en attente est refusée si une autre arrive.
import { useRef } from "react";
import { create } from "zustand";

import { useT } from "../i18n";
import { Button } from "./button";
import { Modal } from "./modal";

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  /** `danger` : bouton de confirmation rouge (effacement). */
  tone?: "default" | "danger";
}

interface Pending {
  options: ConfirmOptions;
  resolve: (ok: boolean) => void;
}

const useConfirmQueue = create<{ pending: Pending | null }>(() => ({ pending: null }));

/** Demande une confirmation ; résout `true` si l'utilisateur confirme, `false` sinon. */
export function askConfirm(options: ConfirmOptions): Promise<boolean> {
  useConfirmQueue.getState().pending?.resolve(false);
  return new Promise((resolve) => useConfirmQueue.setState({ pending: { options, resolve } }));
}

/** Boîte de confirmation contrôlée (utilisable seule). */
export function ConfirmDialog(
  props: ConfirmOptions & { open: boolean; onAnswer: (ok: boolean) => void },
) {
  const t = useT();
  return (
    <Modal
      title={props.title}
      open={props.open}
      onClose={() => props.onAnswer(false)}
      widthClass="max-w-md"
    >
      <p className="mb-4 text-sm">{props.message}</p>
      <div className="flex justify-end gap-2">
        <Button variant="ghost" onClick={() => props.onAnswer(false)}>
          {props.cancelLabel ?? t("confirm_cancel")}
        </Button>
        <Button
          variant={props.tone === "danger" ? "danger" : "primary"}
          onClick={() => props.onAnswer(true)}
        >
          {props.confirmLabel ?? t("confirm_ok")}
        </Button>
      </div>
    </Modal>
  );
}

/** Hôte des confirmations, monté une fois par la coquille. */
export function ConfirmHost() {
  const pending = useConfirmQueue((s) => s.pending);
  const last = useRef<ConfirmOptions | null>(null);
  if (pending) last.current = pending.options;
  const options = pending?.options ?? last.current;
  const answer = (ok: boolean) => {
    const current = useConfirmQueue.getState().pending;
    useConfirmQueue.setState({ pending: null });
    current?.resolve(ok);
  };
  if (!options) return null;
  return <ConfirmDialog {...options} open={pending !== null} onAnswer={answer} />;
}
