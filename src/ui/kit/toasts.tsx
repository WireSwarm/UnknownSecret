// Rôle : affichage des toasts en bas de l'écran (région `status` annoncée aux lecteurs d'écran).
import { useT } from "../i18n";
import { Icon } from "../icons";
import { useToasts } from "./toast";

/** Pile de toasts, montée une fois par la coquille. */
export function Toasts() {
  const toasts = useToasts((s) => s.toasts);
  const dismiss = useToasts((s) => s.dismiss);
  const t = useT();
  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex flex-col items-center gap-2 px-4"
    >
      {toasts.map((x) => (
        <div
          key={x.id}
          className={`net-glass us-toast pointer-events-auto flex max-w-[min(32rem,100%)] items-center gap-3 rounded-full py-1.5 pr-1.5 pl-4 text-sm ${x.tone === "error" ? "text-danger-ink" : "text-ink"}`}
        >
          <span>{x.text}</span>
          {x.action && (
            <button
              type="button"
              className="rounded-full bg-accent px-3 py-1 text-xs font-medium text-accent-ink hover:opacity-90 focus-visible:outline-2 focus-visible:outline-accent"
              onClick={() => {
                x.action?.run();
                dismiss(x.id);
              }}
            >
              {x.action.label}
            </button>
          )}
          <button
            type="button"
            aria-label={t("toast_dismiss")}
            className="flex size-7 items-center justify-center rounded-full text-muted hover:bg-fill focus-visible:outline-2 focus-visible:outline-accent"
            onClick={() => dismiss(x.id)}
          >
            <Icon name="close" size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}
