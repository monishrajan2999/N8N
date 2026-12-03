import { createContext, useCallback, useContext, useMemo, useRef, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);
  const nextId = useRef(1);

  const dismiss = useCallback((id) => setToasts((list) => list.filter((t) => t.id !== id)), []);

  const push = useCallback(
    ({ type = 'info', title, message, timeout = type === 'error' ? 9000 : 5000 }) => {
      const id = nextId.current++;
      setToasts((list) => [...list.slice(-4), { id, type, title, message }]);
      if (timeout) setTimeout(() => dismiss(id), timeout);
    },
    [dismiss],
  );

  const value = useMemo(
    () => ({
      push,
      error: (title, message) => push({ type: 'error', title, message }),
      success: (title, message) => push({ type: 'success', title, message }),
      info: (title, message) => push({ type: 'info', title, message }),
    }),
    [push],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className="toasts" role="region" aria-live="polite" aria-label="Notifications">
        {toasts.map((t) => (
          <div key={t.id} className={`toast toast-${t.type}`} role={t.type === 'error' ? 'alert' : 'status'}>
            <div className="toast-body">
              {t.title && <strong>{t.title}</strong>}
              {t.message && <p>{t.message}</p>}
            </div>
            <button className="icon-btn" onClick={() => dismiss(t.id)} aria-label="Dismiss notification">
              ×
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
