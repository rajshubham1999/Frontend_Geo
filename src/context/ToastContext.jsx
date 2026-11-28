import { createContext, useCallback, useContext, useMemo, useState } from 'react';

const ToastContext = createContext(null);
let nextId = 1;

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), []);

  const push = useCallback((toast) => {
    const id = nextId++;
    setToasts((t) => [{ id, variant: 'info', ...toast }, ...t].slice(0, 5));
    setTimeout(() => dismiss(id), toast.duration ?? 5000);
  }, [dismiss]);

  const api = useMemo(() => ({
    push,
    success: (title, message) => push({ variant: 'success', title, message }),
    error: (title, message) => push({ variant: 'error', title, message, duration: 7000 }),
  }), [push]);

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="toast-stack" role="status" aria-live="polite">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.variant}`} onClick={() => dismiss(t.id)}>
            {t.icon && <span className="toast-icon">{t.icon}</span>}
            <div>
              <div className="toast-title">{t.title}</div>
              {t.message && <div className="toast-msg">{t.message}</div>}
            </div>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
