import { Link } from "react-router-dom";
import { useToast } from "../hooks/useToast";
import { CloseIcon } from "./Icons";

export function ToastContainer() {
  const { toasts, removeToast } = useToast();

  return (
    <div
      aria-live="polite"
      aria-atomic="false"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const toneStyles =
          toast.type === "error"
            ? "border-[var(--danger)] bg-[var(--danger-soft)] text-[var(--danger)]"
            : toast.type === "success"
            ? "border-[var(--accent-cardamom)] bg-[var(--success-soft)] text-[var(--success)]"
            : "border-[var(--border-strong)] bg-[var(--bg-surface)] text-[var(--text-primary)]";

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto animate-fade-up flex items-start justify-between gap-3 rounded-xl border px-4 py-3 shadow-lg backdrop-blur-sm ${toneStyles}`}
          >
            <div className="text-sm font-medium leading-snug">
              <p>{toast.message}</p>
              {toast.action && toast.action.to && (
                <Link
                  to={toast.action.to}
                  state={toast.action.state}
                  onClick={() => removeToast(toast.id)}
                  className="mt-1 inline-block text-xs font-semibold underline underline-offset-2 hover:opacity-80"
                >
                  {toast.action.label}
                </Link>
              )}
            </div>
            <button
              type="button"
              onClick={() => removeToast(toast.id)}
              aria-label="Dismiss notification"
              className="shrink-0 rounded-md p-1 opacity-75 hover:opacity-100 transition-opacity cursor-pointer"
            >
              <CloseIcon className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
