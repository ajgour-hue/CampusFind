import { useToast } from "../context/ToastContext";

const ICONS = {
  success: "circle-check",
  error: "circle-xmark",
  info: "circle-info",
};

export default function Toast() {
  const { toasts, removeToast } = useToast();

  return (
    <div id="toastBox" className="toast-box" aria-live="polite">
      {toasts.map((t) => (
        <div
          key={t.id}
          className={`toast ${t.type} ${t.leaving ? "leaving" : ""}`}
          onClick={() => removeToast(t.id)}
          role="status"
        >
          <i className={`fa-solid fa-${ICONS[t.type] || "circle-info"}`} />
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}
