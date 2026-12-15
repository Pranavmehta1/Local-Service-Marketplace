import { createContext, useCallback, useContext, useState } from 'react';

const ToastContext = createContext(null);

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback((message, type = 'info') => {
    const id = 'toast_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="lf-toast-container" aria-live="polite" aria-atomic="true">
        {toasts.map((toast) => (
          <div key={toast.id} className={`lf-toast lf-toast-${toast.type} lf-toast-enter`} role="status">
            <span className="lf-toast-icon">
              {toast.type === 'success' ? (
                <i className="bi bi-check-circle-fill text-success" />
              ) : toast.type === 'danger' || toast.type === 'error' ? (
                <i className="bi bi-exclamation-triangle-fill text-danger" />
              ) : (
                <i className="bi bi-info-circle-fill text-primary" />
              )}
            </span>
            <span className="lf-toast-msg">{toast.message}</span>
            <button
              type="button"
              className="lf-toast-close"
              aria-label="Close"
              onClick={() => removeToast(toast.id)}
            >
              &times;
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
}
