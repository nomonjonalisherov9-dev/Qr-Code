"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from "lucide-react";
import type { Locale, Theme } from "@/types/admin";
import { getTranslations, type TranslationDict } from "@/lib/i18n";

export type ToastType = "success" | "error" | "warning" | "info";

interface ToastItem {
  id: string;
  type: ToastType;
  message: string;
}

interface ConfirmOptions {
  title?: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  danger?: boolean;
}

interface AppContextValue {
  locale: Locale;
  setLocale: (loc: Locale) => void;
  theme: Theme;
  setTheme: (th: Theme) => void;
  toggleTheme: () => void;
  t: TranslationDict;
  toast: (message: string, type?: ToastType) => void;
  confirm: (options: ConfirmOptions) => Promise<boolean>;
  trackEvent: (
    eventType: "visit" | "qr_generate" | "qr_download" | "qr_copy" | "bulk_export",
    meta?: { qrType?: string; exportFormat?: string }
  ) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>("uz");
  const [theme, setThemeState] = useState<Theme>("light");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    options: ConfirmOptions;
    resolve: (v: boolean) => void;
  } | null>(null);

  useEffect(() => {
    try {
      const savedLocale = localStorage.getItem("qrcraft_locale") as Locale | null;
      if (savedLocale === "uz" || savedLocale === "ru" || savedLocale === "en") {
        setLocaleState(savedLocale);
      }
      const attrTheme = document.documentElement.getAttribute("data-theme") as Theme | null;
      if (attrTheme === "dark" || attrTheme === "light") {
        setThemeState(attrTheme);
      } else {
        const savedTheme = localStorage.getItem("qrcraft_theme") as Theme | null;
        if (savedTheme === "dark" || savedTheme === "light") {
          setThemeState(savedTheme);
          document.documentElement.setAttribute("data-theme", savedTheme);
        }
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const setLocale = useCallback((loc: Locale) => {
    setLocaleState(loc);
    try {
      localStorage.setItem("qrcraft_locale", loc);
    } catch {
      // ignore
    }
  }, []);

  const setTheme = useCallback((th: Theme) => {
    setThemeState(th);
    document.documentElement.setAttribute("data-theme", th);
    try {
      localStorage.setItem("qrcraft_theme", th);
    } catch {
      // ignore
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const toast = useCallback((message: string, type: ToastType = "info") => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  const confirm = useCallback((options: ConfirmOptions) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ options, resolve });
    });
  }, []);

  const handleConfirmClose = (result: boolean) => {
    if (confirmState) {
      confirmState.resolve(result);
      setConfirmState(null);
    }
  };

  const trackEvent = useCallback(
    (
      eventType: "visit" | "qr_generate" | "qr_download" | "qr_copy" | "bulk_export",
      meta?: { qrType?: string; exportFormat?: string }
    ) => {
      try {
        if (eventType === "visit") {
          if (sessionStorage.getItem("qrcraft_visit_tracked")) return;
          sessionStorage.setItem("qrcraft_visit_tracked", "1");
        }
        fetch("/api/analytics", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            event_type: eventType,
            qr_type: meta?.qrType ?? null,
            export_format: meta?.exportFormat ?? null,
          }),
          keepalive: true,
        }).catch(() => {});
      } catch {
        // silent fail when offline
      }
    },
    []
  );

  // Track single visit per browser session
  useEffect(() => {
    trackEvent("visit");
  }, [trackEvent]);

  const t = useMemo(() => getTranslations(locale), [locale]);

  const value = useMemo<AppContextValue>(
    () => ({
      locale,
      setLocale,
      theme,
      setTheme,
      toggleTheme,
      t,
      toast,
      confirm,
      trackEvent,
    }),
    [locale, setLocale, theme, setTheme, toggleTheme, t, toast, confirm, trackEvent]
  );

  return (
    <AppContext.Provider value={value}>
      {children}

      {/* Toast Stack */}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2.5 max-w-[92vw] sm:max-w-sm pointer-events-none"
      >
        {toasts.map((item) => {
          const Icon =
            item.type === "success"
              ? CheckCircle2
              : item.type === "error"
                ? XCircle
                : item.type === "warning"
                  ? AlertTriangle
                  : Info;
          const colorClass =
            item.type === "success"
              ? "text-[var(--success)]"
              : item.type === "error"
                ? "text-[var(--danger)]"
                : item.type === "warning"
                  ? "text-[var(--warning)]"
                  : "text-[var(--accent)]";
          return (
            <div
              key={item.id}
              className="pointer-events-auto flex items-center gap-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-4 py-3 text-sm text-[var(--text)] shadow-lg transition-all duration-200 animate-in fade-in slide-in-from-bottom-2"
            >
              <Icon className={`h-4 w-4 shrink-0 ${colorClass}`} />
              <span className="flex-1 font-medium leading-snug">{item.message}</span>
              <button
                type="button"
                onClick={() => setToasts((prev) => prev.filter((x) => x.id !== item.id))}
                className="rounded-md p-1 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] transition-colors"
                aria-label="Close"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          );
        })}
      </div>

      {/* Custom Confirm Modal (Never window.confirm) */}
      {confirmState && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => handleConfirmClose(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="text-lg font-bold text-[var(--text)]">
              {confirmState.options.title ?? t.modal.confirmTitle}
            </h3>
            <p className="mt-2 text-sm text-[var(--text-muted)] leading-relaxed">
              {confirmState.options.message}
            </p>
            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => handleConfirmClose(false)}
                className="studio-btn rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-sm font-semibold text-[var(--text)] hover:border-[var(--text-muted)]"
              >
                {confirmState.options.cancelLabel ?? t.modal.cancel}
              </button>
              <button
                type="button"
                onClick={() => handleConfirmClose(true)}
                className={`studio-btn rounded-xl px-4 py-2 text-sm font-semibold text-white ${
                  confirmState.options.danger
                    ? "bg-[var(--danger)] hover:opacity-90"
                    : "bg-[var(--accent)] hover:bg-[var(--accent-hover)]"
                }`}
              >
                {confirmState.options.confirmLabel ?? t.modal.confirm}
              </button>
            </div>
          </div>
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used inside AppProvider");
  return ctx;
}
