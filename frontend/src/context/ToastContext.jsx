import React, { createContext, useContext, useState, useCallback } from "react";
import { CheckCircle2, AlertCircle, Info, AlertTriangle, X } from "lucide-react";

const ToastContext = createContext(null);

const VARIANT_STYLES = {
  success: {
    border: "border-emerald-500/35",
    bg: "bg-[#0E1513]/95",
    icon: CheckCircle2,
    iconClass: "text-emerald-400"
  },
  error: {
    border: "border-rose-500/35",
    bg: "bg-[#160E12]/95",
    icon: AlertCircle,
    iconClass: "text-rose-400"
  },
  warning: {
    border: "border-amber-500/35",
    bg: "bg-[#15120C]/95",
    icon: AlertTriangle,
    iconClass: "text-amber-400"
  },
  info: {
    border: "border-indigo-500/35",
    bg: "bg-[#0E1118]/95",
    icon: Info,
    iconClass: "text-indigo-400"
  }
};

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, { variant = "info", duration = 3500 } = {}) => {
      if (!message) return;
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, variant }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  const toast = {
    success: (msg, opts) => showToast(msg, { ...opts, variant: "success" }),
    error: (msg, opts) => showToast(msg, { ...opts, variant: "error" }),
    warning: (msg, opts) => showToast(msg, { ...opts, variant: "warning" }),
    info: (msg, opts) => showToast(msg, { ...opts, variant: "info" })
  };

  return (
    <ToastContext.Provider value={{ toast, showToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[10000] flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none">
        {toasts.map((t) => {
          const cfg = VARIANT_STYLES[t.variant] || VARIANT_STYLES.info;
          const Icon = cfg.icon;
          return (
            <div
              key={t.id}
              className={`pointer-events-auto flex items-start gap-2.5 px-3.5 py-2.5 rounded-lg border backdrop-blur-md shadow-2xl text-xs text-zinc-100 ${cfg.bg} ${cfg.border}`}
            >
              <Icon size={15} className={`shrink-0 mt-0.5 ${cfg.iconClass}`} />
              <span className="flex-1 leading-relaxed">{t.message}</span>
              <button
                type="button"
                onClick={() => removeToast(t.id)}
                className="text-zinc-500 hover:text-zinc-200 shrink-0 cursor-pointer"
                aria-label="Close notification"
              >
                <X size={13} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    return {
      toast: {
        success: () => {},
        error: () => {},
        warning: () => {},
        info: () => {}
      },
      showToast: () => {}
    };
  }
  return ctx;
};
