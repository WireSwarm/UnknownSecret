// Rôle : toasts (retours brefs : copié, erreur d'import, avec action éventuelle) : magasin et fonction `toast`.
// Contrainte : un toast disparaît seul après `ttl` ms ; avec une action il reste plus longtemps.
import { create } from "zustand";

export interface Toast {
  readonly id: number;
  readonly text: string;
  readonly tone: "ok" | "error";
  readonly action?: { readonly label: string; readonly run: () => void };
}

interface ToastState {
  toasts: readonly Toast[];
  push(t: Omit<Toast, "id">, ttl: number): number;
  dismiss(id: number): void;
}

let next = 1;

/** Pile de toasts. */
export const useToasts = create<ToastState>((set, get) => ({
  toasts: [],
  push: (t, ttl) => {
    const id = next++;
    set({ toasts: [...get().toasts.slice(-3), { ...t, id }] });
    setTimeout(() => get().dismiss(id), ttl);
    return id;
  },
  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

/** Affiche un toast ; renvoie son id. */
export function toast(
  text: string,
  options: { tone?: Toast["tone"]; action?: Toast["action"]; ttl?: number } = {},
): number {
  return useToasts
    .getState()
    .push(
      { text, tone: options.tone ?? "ok", action: options.action },
      options.ttl ?? (options.action ? 8000 : 3500),
    );
}
