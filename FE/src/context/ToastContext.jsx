import { createContext, useContext, useState, useCallback, useRef, useMemo } from 'react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);
  const idCounter = useRef(0);

  const showToast = useCallback(
    (message, type = 'info', duration = 4000, variant = 'app') => {
      const id = ++idCounter.current;
      setToasts((prev) => [...prev, { id, message, type, variant, fading: false }]);

      setTimeout(() => {
        setToasts((prev) =>
          prev.map((t) => (t.id === id ? { ...t, fading: true } : t))
        );
        setTimeout(() => {
          setToasts((prev) => prev.filter((t) => t.id !== id));
        }, 300);
      }, duration);
    },
    []
  );

  const appToasts = toasts.filter((t) => t.variant !== 'landing');
  const landingToasts = toasts.filter((t) => t.variant === 'landing');

  const getIcon = (type) => {
    if (type === 'error') return '🔒';
    if (type === 'success') return '✓';
    if (type === 'warning') return '⚠️';
    return 'ℹ️';
  };

  const contextValue = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      {appToasts.length > 0 && (
        <div
          id="toastContainer"
          className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 flex flex-col gap-2.5 z-[2000] max-w-[calc(100vw-2rem)]"
          aria-live="polite"
        >
          {appToasts.map((t) => (
            <div
              key={t.id}
              className={`toast toast-${t.type} transition-all duration-300 ${
                t.fading ? 'opacity-0 translate-x-full' : 'opacity-100 translate-x-0'
              }`}
            >
              <span>{getIcon(t.type)}</span>
              <div className="toast-message">{t.message}</div>
            </div>
          ))}
        </div>
      )}

      {landingToasts.length > 0 && (
        <div
          id="landingToastContainer"
          className="landing-toast-container"
          aria-live="polite"
        >
          {landingToasts.map((t) => (
            <div
              key={t.id}
              className={`landing-toast toast-${t.type}${t.fading ? ' fade-out' : ''}`}
            >
              {t.message}
            </div>
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used within ToastProvider');
  return ctx;
};
