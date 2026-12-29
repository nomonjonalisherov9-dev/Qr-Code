"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Clock,
  HelpCircle,
  Layers,
  LayoutGrid,
  Link2,
  Megaphone,
  Moon,
  QrCode,
  ScanLine,
  Sliders,
  Sun,
  Wrench,
  X,
} from "lucide-react";
import type {
  QRConfig,
  QRHistoryItem,
  QRTemplateItem,
  StudioBackground,
} from "@/types/qr";
import type {
  AnnouncementRecord,
  FAQRecord,
  Locale,
  SiteSettingsRecord,
} from "@/types/admin";
import {
  COLOR_PALETTES,
  DEFAULT_QR_CONFIG,
  logoPresetToDataUrl,
} from "@/lib/fallback-data";
import { encodeQRPayload } from "@/lib/qr-utils";
import { useApp } from "@/components/providers/AppContext";
import { QREditorPanel } from "@/components/qr/QREditorPanel";
import { QRPreviewStage } from "@/components/qr/QRPreviewStage";
import { TemplatesGallery } from "@/components/sections/TemplatesGallery";
import { QRScannerPanel } from "@/components/sections/QRScannerPanel";
import { BulkQRPanel } from "@/components/sections/BulkQRPanel";
import { DynamicQRPanel } from "@/components/sections/DynamicQRPanel";
import { FAQSection, HistoryPanel } from "@/components/sections/HistoryAndFAQ";
import { StudioFooter } from "@/components/layout/StudioFooter";

type ActiveSection =
  | "editor"
  | "templates"
  | "scanner"
  | "bulk"
  | "dynamic"
  | "history"
  | "faq";

interface QRCraftStudioProps {
  initialTemplates: QRTemplateItem[];
  initialBackgrounds: StudioBackground[];
  initialFaqs: FAQRecord[];
  initialAnnouncements: AnnouncementRecord[];
  initialSettings: SiteSettingsRecord;
  supabaseReady: boolean;
}

const HISTORY_STORAGE_KEY = "qrcraft_history_v1";
const LAST_CONFIG_KEY = "qrcraft_last_config_v1";
const MAX_HISTORY = 20;
const MAX_UNDO = 40;

export function QRCraftStudio({
  initialTemplates,
  initialBackgrounds,
  initialFaqs,
  initialAnnouncements,
  initialSettings,
  supabaseReady,
}: QRCraftStudioProps) {
  const { locale, setLocale, theme, toggleTheme, t, toast, confirm, trackEvent } =
    useApp();

  const [section, setSection] = useState<ActiveSection>("editor");
  const [config, setConfig] = useState<QRConfig>(DEFAULT_QR_CONFIG);
  const [undoStack, setUndoStack] = useState<QRConfig[]>([]);
  const [redoStack, setRedoStack] = useState<QRConfig[]>([]);

  // Memory-only binary media (NEVER persisted to localStorage or sent to server)
  const [uploadedLogoUrl, setUploadedLogoUrl] = useState<string | null>(null);
  const [customBgImageUrl, setCustomBgImageUrl] = useState<string | null>(null);

  const [history, setHistory] = useState<QRHistoryItem[]>([]);
  const [dismissedBannerIds, setDismissedBannerIds] = useState<string[]>([]);

  // Restore lightweight JSON config & history from localStorage
  useEffect(() => {
    try {
      const savedConfig = localStorage.getItem(LAST_CONFIG_KEY);
      if (savedConfig) {
        const parsed = JSON.parse(savedConfig) as Partial<QRConfig>;
        setConfig((prev) => ({
          ...prev,
          ...parsed,
          contentData: { ...prev.contentData, ...(parsed.contentData ?? {}) },
          // Never restore image cardBgType without in-memory image
          cardBgType: parsed.cardBgType === "image" ? "solid" : (parsed.cardBgType ?? prev.cardBgType),
        }));
      }
      const savedHistory = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (savedHistory) {
        const parsedHist = JSON.parse(savedHistory) as QRHistoryItem[];
        if (Array.isArray(parsedHist)) {
          setHistory(parsedHist.slice(0, MAX_HISTORY));
        }
      }
    } catch {
      // ignore corrupted storage
    }
  }, []);

  // Persist lightweight JSON config only
  useEffect(() => {
    try {
      const safeToStore: QRConfig = {
        ...config,
        cardBgType: config.cardBgType === "image" ? "solid" : config.cardBgType,
      };
      localStorage.setItem(LAST_CONFIG_KEY, JSON.stringify(safeToStore));
    } catch {
      // ignore quota errors
    }
  }, [config]);

  const handleChangeConfig = useCallback((next: QRConfig, pushHistory = false) => {
    setConfig((prev) => {
      if (pushHistory) {
        setUndoStack((u) => [...u.slice(-(MAX_UNDO - 1)), prev]);
        setRedoStack([]);
      }
      return next;
    });
  }, []);

  const handleUndo = useCallback(() => {
    setUndoStack((u) => {
      if (u.length === 0) return u;
      const previous = u[u.length - 1];
      setConfig((curr) => {
        setRedoStack((r) => [...r.slice(-(MAX_UNDO - 1)), curr]);
        return previous;
      });
      return u.slice(0, -1);
    });
  }, []);

  const handleRedo = useCallback(() => {
    setRedoStack((r) => {
      if (r.length === 0) return r;
      const next = r[r.length - 1];
      setConfig((curr) => {
        setUndoStack((u) => [...u.slice(-(MAX_UNDO - 1)), curr]);
        return next;
      });
      return r.slice(0, -1);
    });
  }, []);

  const handleReset = useCallback(async () => {
    const ok = await confirm({
      message: t.modal.deleteConfirm,
      danger: true,
    });
    if (!ok) return;
    setUndoStack((u) => [...u.slice(-(MAX_UNDO - 1)), config]);
    setRedoStack([]);
    setUploadedLogoUrl(null);
    setCustomBgImageUrl(null);
    setConfig(DEFAULT_QR_CONFIG);
    toast(t.preview.resetDone, "info");
  }, [confirm, t, config, toast]);

  const handleRandomize = useCallback(() => {
    const pal = COLOR_PALETTES[Math.floor(Math.random() * COLOR_PALETTES.length)];
    const dots: QRConfig["dotType"][] = [
      "rounded",
      "dots",
      "classy",
      "classy-rounded",
      "extra-rounded",
    ];
    const dot = dots[Math.floor(Math.random() * dots.length)];
    handleChangeConfig(
      {
        ...config,
        fgType: pal.fgType,
        fgColor: pal.fgColor,
        fgColor2: pal.fgColor2,
        fgGradientAngle: pal.fgAngle,
        useCustomCornerColors: true,
        cornerSquareColor: pal.cornerSquareColor,
        cornerDotColor: pal.cornerDotColor,
        dotType: dot,
        cardBgId: "custom",
        cardBgType: pal.bgType,
        cardBgColor: pal.bgColor,
        cardBgColor2: pal.bgColor2 ?? pal.bgColor,
        cardBgColor3: undefined,
        cardBgAngle: pal.bgAngle ?? 135,
      },
      true
    );
    toast(t.preview.randomized, "success");
  }, [config, handleChangeConfig, toast, t]);

  const saveHistoryEntry = useCallback(
    (encodedOverride?: string) => {
      const encoded =
        encodedOverride ?? encodeQRPayload(config.contentType, config.contentData);
      const safeConfig: QRConfig = {
        ...config,
        cardBgType: config.cardBgType === "image" ? "solid" : config.cardBgType,
      };
      const item: QRHistoryItem = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        createdAt: new Date().toISOString(),
        label: config.frameText.trim() || t.contentTypes[config.contentType],
        contentType: config.contentType,
        encodedPreview: encoded.slice(0, 72),
        config: safeConfig,
      };
      setHistory((prev) => {
        const next = [item, ...prev].slice(0, MAX_HISTORY);
        try {
          localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    },
    [config, t]
  );

  const effectiveLogoUrl = useMemo(() => {
    if (uploadedLogoUrl) return uploadedLogoUrl;
    return logoPresetToDataUrl(config.logoPresetId);
  }, [uploadedLogoUrl, config.logoPresetId]);

  const activeBanner = useMemo(() => {
    return initialAnnouncements.find((a) => !dismissedBannerIds.includes(a.id)) ?? null;
  }, [initialAnnouncements, dismissedBannerIds]);

  const navItems: Array<{
    id: ActiveSection;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "editor", label: t.nav.editor, icon: Sliders },
    { id: "templates", label: t.nav.templates, icon: LayoutGrid },
    { id: "scanner", label: t.nav.scanner, icon: ScanLine },
    { id: "bulk", label: t.nav.bulk, icon: Layers },
    { id: "dynamic", label: t.nav.dynamic, icon: Link2 },
    { id: "history", label: t.nav.history, icon: Clock },
    { id: "faq", label: t.nav.faq, icon: HelpCircle },
  ];

  // Maintenance Mode Gate
  if (initialSettings.maintenance_mode) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] p-6 text-center">
        <div className="max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-8 shadow-lg space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
            <Wrench className="h-7 w-7" />
          </div>
          <h1 className="text-2xl font-extrabold text-[var(--text)]">
            {initialSettings.site_name} — Texnik ishlar
          </h1>
          <p className="text-sm text-[var(--text-muted)]">
            Platformada yangilanish ishlari olib borilmoqda. Tez orada qaytamiz.
          </p>
          <Link
            href="/admin"
            className="studio-btn inline-flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-xs font-bold text-[var(--text)]"
          >
            Admin Panel
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg)] text-[var(--text)]">
      {/* Trilingual Announcement Banner */}
      {activeBanner && (
        <div
          className={`border-b border-[var(--border)] px-4 py-2.5 text-xs font-semibold ${
            activeBanner.type === "warning"
              ? "bg-[var(--warning)]/15 text-[var(--text)]"
              : activeBanner.type === "promo"
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--accent-soft)] text-[var(--text)]"
          }`}
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Megaphone className="h-3.5 w-3.5 shrink-0" />
              <span className="font-bold">
                {locale === "ru"
                  ? activeBanner.title_ru
                  : locale === "en"
                    ? activeBanner.title_en
                    : activeBanner.title_uz}
              </span>
              <span className="opacity-90">
                {locale === "ru"
                  ? activeBanner.message_ru
                  : locale === "en"
                    ? activeBanner.message_en
                    : activeBanner.message_uz}
              </span>
              {activeBanner.cta_url && (
                <a
                  href={activeBanner.cta_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-bold"
                >
                  {(locale === "ru"
                    ? activeBanner.cta_label_ru
                    : locale === "en"
                      ? activeBanner.cta_label_en
                      : activeBanner.cta_label_uz) || "Batafsil"}
                </a>
              )}
            </div>
            <button
              type="button"
              onClick={() =>
                setDismissedBannerIds((prev) => [...prev, activeBanner.id])
              }
              className="rounded-md p-1 opacity-75 hover:opacity-100"
              aria-label="Dismiss"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Studio Precision Header (NO Admin link here!) */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          {/* Logo */}
          <button
            type="button"
            onClick={() => setSection("editor")}
            className="studio-btn flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-xs">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-1.5">
                <span className="text-base font-extrabold tracking-tight text-[var(--text)]">
                  {initialSettings.site_name || "QRCraft"}
                </span>
                <span className="font-mono-code hidden sm:inline rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                  PRO
                </span>
              </div>
              <p className="hidden md:block text-[11px] font-medium text-[var(--text-muted)]">
                {t.brandTagline}
              </p>
            </div>
          </button>

          {/* Desktop Navigation Pills */}
          <nav className="hidden lg:flex items-center gap-1 rounded-2xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-1">
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  className={`studio-btn inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold ${
                    active
                      ? "bg-[var(--surface)] text-[var(--accent)] shadow-xs border border-[var(--border)]"
                      : "text-[var(--text-muted)] hover:text-[var(--text)] border border-transparent"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Locale & Theme Controls */}
          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-0.5">
              {(["uz", "ru", "en"] as Locale[]).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocale(loc)}
                  className={`studio-btn rounded-lg px-2 py-1 text-[11px] font-bold uppercase ${
                    locale === loc
                      ? "bg-[var(--surface)] text-[var(--accent)] shadow-xs"
                      : "text-[var(--text-muted)] hover:text-[var(--text)]"
                  }`}
                >
                  {loc}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="studio-btn flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
            >
              {theme === "dark" ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>
          </div>
        </div>

        {/* Mobile Horizontal Section Bar */}
        <div className="no-scrollbar flex lg:hidden items-center gap-1.5 overflow-x-auto border-t border-[var(--border)] bg-[var(--surface)] px-4 py-2">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`studio-btn inline-flex shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                  active
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface-2)]/60 text-[var(--text-muted)]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>
      </header>

      {/* Main Content Workspace */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        {section === "editor" && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Mobile: Preview on top (order-1), Desktop: Right sticky column (lg:order-2 lg:col-span-5) */}
            <div className="order-1 lg:order-2 lg:col-span-5 lg:sticky lg:top-20">
              <QRPreviewStage
                config={config}
                onChangeConfig={handleChangeConfig}
                logoDataUrl={effectiveLogoUrl}
                customBgImageUrl={customBgImageUrl}
                backgrounds={initialBackgrounds}
                canUndo={undoStack.length > 0}
                canRedo={redoStack.length > 0}
                onUndo={handleUndo}
                onRedo={handleRedo}
                onReset={handleReset}
                onRandomize={handleRandomize}
                onAfterExport={(encoded) => {
                  saveHistoryEntry(encoded);
                  trackEvent("qr_generate", { qrType: config.contentType });
                }}
              />
            </div>

            {/* Mobile: Controls below (order-2), Desktop: Left column (lg:order-1 lg:col-span-7) */}
            <div className="order-2 lg:order-1 lg:col-span-7">
              <QREditorPanel
                config={config}
                onChangeConfig={handleChangeConfig}
                uploadedLogoUrl={uploadedLogoUrl}
                onChangeUploadedLogo={setUploadedLogoUrl}
                customBgImageUrl={customBgImageUrl}
                onChangeCustomBgImage={setCustomBgImageUrl}
                maxLogoSizeMb={initialSettings.max_logo_size_mb || 5}
              />
            </div>
          </div>
        )}

        {section === "templates" && (
          <TemplatesGallery
            templates={initialTemplates}
            onApplyTemplate={(tpl) => {
              setUploadedLogoUrl(null);
              handleChangeConfig(
                {
                  ...config,
                  ...tpl.config,
                  contentData: config.contentData,
                },
                true
              );
              setSection("editor");
              toast(t.templates.appliedToast, "success");
            }}
          />
        )}

        {section === "scanner" && (
          <QRScannerPanel
            onUseInEditor={(decoded) => {
              const isUrl = /^https?:\/\//i.test(decoded);
              handleChangeConfig(
                {
                  ...config,
                  contentType: isUrl ? "url" : "text",
                  contentData: {
                    ...config.contentData,
                    url: isUrl ? decoded : config.contentData.url,
                    text: !isUrl ? decoded : config.contentData.text,
                  },
                },
                true
              );
              setSection("editor");
            }}
          />
        )}

        {section === "bulk" && (
          <BulkQRPanel
            config={config}
            logoDataUrl={effectiveLogoUrl}
            customBgImageUrl={customBgImageUrl}
          />
        )}

        {section === "dynamic" && (
          <DynamicQRPanel
            supabaseReady={supabaseReady}
            allowPublicDynamic={initialSettings.allow_public_dynamic_qr}
            onUseShortUrl={(shortUrl) => {
              handleChangeConfig(
                {
                  ...config,
                  contentType: "url",
                  contentData: {
                    ...config.contentData,
                    url: shortUrl,
                  },
                },
                true
              );
              setSection("editor");
            }}
          />
        )}

        {section === "history" && (
          <HistoryPanel
            history={history}
            onSaveCurrent={() => {
              saveHistoryEntry();
              toast(t.history.savedToast, "success");
            }}
            onLoadItem={(item) => {
              handleChangeConfig(item.config, true);
              setSection("editor");
            }}
            onDeleteItem={(id) => {
              setHistory((prev) => {
                const next = prev.filter((x) => x.id !== id);
                try {
                  localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(next));
                } catch {
                  // ignore
                }
                return next;
              });
            }}
            onClearAll={() => {
              setHistory([]);
              try {
                localStorage.removeItem(HISTORY_STORAGE_KEY);
              } catch {
                // ignore
              }
            }}
          />
        )}

        {section === "faq" && <FAQSection faqs={initialFaqs} />}
      </main>

      <StudioFooter settings={initialSettings} />
    </div>
  );
}
