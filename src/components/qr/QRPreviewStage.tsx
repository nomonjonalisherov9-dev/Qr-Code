"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  Printer,
  Redo2,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Undo2,
  Wand2,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Sun,
} from "lucide-react";
import type {
  ExportFormat,
  ExportSize,
  QRConfig,
  StudioBackground,
} from "@/types/qr";
import {
  applyStudioBackgroundToConfig,
  assessQRContrast,
  buildQRCodeStylingOptions,
  computeFixedFgColor,
  encodeQRPayload,
  getAmbientColor,
  getCardBackgroundCss,
  getRoundedLogoDataUrl,
} from "@/lib/qr-utils";
import { exportQRFile, renderCompositeCanvas } from "@/lib/qr-export";
import { useApp } from "@/components/providers/AppContext";

interface QRPreviewStageProps {
  config: QRConfig;
  onChangeConfig: (next: QRConfig, pushHistory?: boolean) => void;
  logoDataUrl: string | null;
  customBgImageUrl: string | null;
  backgrounds: StudioBackground[];
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onRandomize: () => void;
  onAfterExport?: (encoded: string) => void;
  compactMobile?: boolean;
}

const EXPORT_SIZES: ExportSize[] = [512, 1024, 2048, 4096];

export function QRPreviewStage({
  config,
  onChangeConfig,
  logoDataUrl,
  customBgImageUrl,
  backgrounds,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onReset,
  onRandomize,
  onAfterExport,
}: QRPreviewStageProps) {
  const { t, toast, trackEvent } = useApp();
  const qrContainerRef = useRef<HTMLDivElement | null>(null);
  const qrInstanceRef = useRef<import("qr-code-styling").default | null>(null);
  const sliderRef = useRef<HTMLDivElement | null>(null);

  const [exportSize, setExportSize] = useState<ExportSize>(1024);
  const [exporting, setExporting] = useState<ExportFormat | null>(null);
  const [copying, setCopying] = useState(false);

  const encodedData = useMemo(
    () => encodeQRPayload(config.contentType, config.contentData),
    [config.contentType, config.contentData]
  );

  const contrast = useMemo(() => assessQRContrast(config), [config]);
  const ambientColor = useMemo(() => getAmbientColor(config), [config]);
  const cardBgCss = useMemo(
    () => getCardBackgroundCss(config, customBgImageUrl),
    [config, customBgImageUrl]
  );

  // Dynamically load & update qr-code-styling strictly on client
  useEffect(() => {
    let cancelled = false;
    async function renderLiveQR() {
      if (!qrContainerRef.current) return;
      const { default: QRCodeStyling } = await import("qr-code-styling");
      if (cancelled) return;

      const preparedLogo = logoDataUrl
        ? await getRoundedLogoDataUrl(logoDataUrl, config.logoRadius)
        : null;
      if (cancelled) return;

      const opts = buildQRCodeStylingOptions(config, encodedData, preparedLogo, 240);

      if (!qrInstanceRef.current) {
        const instance = new QRCodeStyling(opts);
        qrInstanceRef.current = instance;
        if (qrContainerRef.current) {
          qrContainerRef.current.innerHTML = "";
          instance.append(qrContainerRef.current);
        }
      } else {
        qrInstanceRef.current.update(opts);
      }
    }

    renderLiveQR();
    return () => {
      cancelled = true;
    };
  }, [config, encodedData, logoDataUrl]);

  const handleFixContrast = () => {
    const bgHex =
      config.cardBgType === "transparent" || config.cardBgType === "image"
        ? "#FFFFFF"
        : config.cardBgColor;
    const fixedFg = computeFixedFgColor(bgHex);
    onChangeConfig(
      {
        ...config,
        fgType: "solid",
        fgColor: fixedFg,
        fgColor2: fixedFg,
        cornerSquareColor: fixedFg,
        cornerDotColor: fixedFg,
      },
      true
    );
    toast(t.preview.contrastFixed, "success");
  };

  const handleDownload = async (format: ExportFormat) => {
    try {
      setExporting(format);
      await exportQRFile(
        config,
        encodedData,
        logoDataUrl,
        customBgImageUrl,
        format,
        exportSize,
        `qrcraft-${config.contentType}-${exportSize}`
      );
      trackEvent("qr_download", {
        qrType: config.contentType,
        exportFormat: format,
      });
      onAfterExport?.(encodedData);
      toast(t.preview.downloaded, "success");
    } catch {
      toast("Export error", "error");
    } finally {
      setExporting(null);
    }
  };

  const handleCopyPng = async () => {
    try {
      setCopying(true);
      const canvas = await renderCompositeCanvas(
        config,
        encodedData,
        logoDataUrl,
        customBgImageUrl,
        1024,
        false
      );
      const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Blob error"))), "image/png");
      });
      if (navigator.clipboard && typeof ClipboardItem !== "undefined") {
        await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })]);
        trackEvent("qr_copy", { qrType: config.contentType, exportFormat: "png" });
        toast(t.preview.copied, "success");
      } else {
        toast(t.preview.copyError, "warning");
      }
    } catch {
      toast(t.preview.copyError, "warning");
    } finally {
      setCopying(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const scrollSlider = (dir: -1 | 1) => {
    if (!sliderRef.current) return;
    sliderRef.current.scrollBy({ left: dir * 240, behavior: "smooth" });
  };

  const shadowAlpha = (config.cardShadow / 100) * 0.28;
  const cardBoxShadow =
    config.cardShadow > 0
      ? `0 ${Math.round(config.cardShadow * 0.28)}px ${Math.round(
          config.cardShadow * 0.65
        )}px -8px rgba(15, 20, 18, ${shadowAlpha.toFixed(2)})`
      : "none";

  const frameCaption = config.frameText.trim();

  return (
    <div className="space-y-4">
      {/* Top Action Bar: Undo / Redo / Randomize / Reset / Ambient Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2.5">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onUndo}
            disabled={!canUndo}
            title={t.preview.undo}
            className="studio-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)] disabled:opacity-40"
          >
            <Undo2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.preview.undo}</span>
          </button>
          <button
            type="button"
            onClick={onRedo}
            disabled={!canRedo}
            title={t.preview.redo}
            className="studio-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)] disabled:opacity-40"
          >
            <Redo2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">{t.preview.redo}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onRandomize}
            className="studio-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--accent-soft)] px-3 py-1.5 text-xs font-semibold text-[var(--accent)] hover:border-[var(--accent)]"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{t.colorBg.randomize}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onChangeConfig({ ...config, ambientGlow: !config.ambientGlow }, false)
            }
            title={t.preview.ambientGlow}
            className={`studio-btn inline-flex items-center gap-1 rounded-xl border px-2.5 py-1.5 text-xs font-semibold ${
              config.ambientGlow
                ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)]"
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onReset}
            title={t.preview.reset}
            className="studio-btn inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text-muted)] hover:text-[var(--danger)] hover:border-[var(--danger)]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Live Preview Stage */}
      <div className="relative overflow-hidden rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-8 stage-grid">
        {/* Dynamic Ambient Glow */}
        {config.ambientGlow && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full blur-3xl transition-colors duration-500"
            style={{
              backgroundColor: ambientColor,
              opacity: 0.22,
            }}
          />
        )}

        {/* QR Printable Card Wrapper */}
        <div
          id="qr-print-area"
          className="relative z-10 mx-auto flex w-full items-center justify-center py-2"
        >
          <div
            className={`relative overflow-hidden transition-all duration-300 ${
              config.cardBgType === "transparent" ? "checkerboard-bg" : ""
            }`}
            style={{
              borderRadius: `${config.cardRadius}px`,
              boxShadow: cardBoxShadow,
              border:
                config.frameStyle === "rounded-card"
                  ? `3px solid ${config.frameColor}`
                  : config.frameStyle === "phone"
                    ? `6px solid ${config.frameColor}`
                    : config.frameStyle === "minimal-border"
                      ? `2px solid ${config.frameColor}`
                      : "1px solid var(--border)",
              maxWidth: "330px",
              width: "100%",
            }}
          >
            {/* Background Layer */}
            {config.cardBgType !== "transparent" && (
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 transition-all duration-300"
                style={{
                  background: cardBgCss,
                  opacity: config.cardBgOpacity / 100,
                }}
              />
            )}

            {/* Subtle Grain Overlay */}
            {config.cardBgGrain && config.cardBgType !== "transparent" && (
              <div
                aria-hidden="true"
                className="grain-overlay pointer-events-none absolute inset-0"
              />
            )}

            {/* Frame: Top Banner */}
            {config.frameStyle === "top-banner" && (
              <div
                className="relative z-10 flex items-center justify-center px-4 py-3 text-center font-bold tracking-wide"
                style={{
                  backgroundColor: config.frameColor,
                  color: config.frameTextColor,
                  fontSize: `${config.frameTextSize}px`,
                }}
              >
                {frameCaption || "SCAN ME"}
              </div>
            )}

            {/* Frame: Phone Notch */}
            {config.frameStyle === "phone" && (
              <div className="relative z-10 flex justify-center pt-3">
                <div
                  className="h-3.5 w-20 rounded-full"
                  style={{ backgroundColor: config.frameColor }}
                />
              </div>
            )}

            {/* QR Code Canvas Area */}
            <div
              className="relative z-10 flex items-center justify-center"
              style={{
                padding: `${Math.max(10, Math.round(config.cardPadding * 0.85))}px`,
              }}
            >
              {/* Frame: Corner Brackets */}
              {config.frameStyle === "corner-brackets" && (
                <>
                  <span
                    className="pointer-events-none absolute left-3 top-3 h-6 w-6 rounded-tl-md border-l-[3.5px] border-t-[3.5px]"
                    style={{ borderColor: config.frameColor }}
                  />
                  <span
                    className="pointer-events-none absolute right-3 top-3 h-6 w-6 rounded-tr-md border-r-[3.5px] border-t-[3.5px]"
                    style={{ borderColor: config.frameColor }}
                  />
                  <span
                    className="pointer-events-none absolute bottom-3 left-3 h-6 w-6 rounded-bl-md border-b-[3.5px] border-l-[3.5px]"
                    style={{ borderColor: config.frameColor }}
                  />
                  <span
                    className="pointer-events-none absolute bottom-3 right-3 h-6 w-6 rounded-br-md border-b-[3.5px] border-r-[3.5px]"
                    style={{ borderColor: config.frameColor }}
                  />
                </>
              )}

              <div
                ref={qrContainerRef}
                className="flex items-center justify-center [&>svg]:h-auto [&>svg]:max-w-full"
              />
            </div>

            {/* Frame: Bottom Banner */}
            {config.frameStyle === "bottom-banner" && (
              <div
                className="relative z-10 flex items-center justify-center px-4 py-3 text-center font-bold tracking-wide"
                style={{
                  backgroundColor: config.frameColor,
                  color: config.frameTextColor,
                  fontSize: `${config.frameTextSize}px`,
                }}
              >
                {frameCaption || "SKANERLANG"}
              </div>
            )}

            {/* Frame: Rounded Card / Phone / Badge */}
            {(config.frameStyle === "rounded-card" ||
              config.frameStyle === "phone" ||
              config.frameStyle === "badge") && (
              <div className="relative z-10 px-4 pb-4">
                {config.frameStyle === "badge" && (
                  <div
                    className="mb-3 border-t-2 border-dashed opacity-35"
                    style={{ borderColor: config.frameColor }}
                  />
                )}
                <div
                  className={`mx-auto flex items-center justify-center px-5 py-2 text-center font-bold tracking-wide ${
                    config.frameStyle === "phone" ? "rounded-xl" : "rounded-full"
                  }`}
                  style={{
                    backgroundColor: config.frameColor,
                    color: config.frameTextColor,
                    fontSize: `${config.frameTextSize}px`,
                    maxWidth: config.frameStyle === "phone" ? "100%" : "82%",
                  }}
                >
                  {frameCaption || "SKANERLANG"}
                </div>
              </div>
            )}

            {/* Frame: Corner Brackets / Minimal Border caption */}
            {(config.frameStyle === "corner-brackets" ||
              config.frameStyle === "minimal-border") &&
              frameCaption && (
                <div
                  className="relative z-10 pb-3.5 text-center font-bold tracking-wider"
                  style={{
                    color: config.frameTextColor,
                    fontSize: `${config.frameTextSize}px`,
                  }}
                >
                  {frameCaption}
                </div>
              )}
          </div>
        </div>

        {/* WCAG Contrast Checker Strip */}
        <div className="relative z-10 mt-5 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/95 px-3.5 py-2.5 backdrop-blur-xs">
          <div className="flex items-center gap-2">
            {contrast.level === "excellent" ? (
              <CheckCircle2 className="h-4 w-4 shrink-0 text-[var(--success)]" />
            ) : contrast.level === "medium" ? (
              <AlertTriangle className="h-4 w-4 shrink-0 text-[var(--warning)]" />
            ) : (
              <XCircle className="h-4 w-4 shrink-0 text-[var(--danger)]" />
            )}
            <span className="text-xs font-semibold text-[var(--text)]">
              {contrast.level === "excellent"
                ? t.colorBg.contrastExcellent
                : contrast.level === "medium"
                  ? t.colorBg.contrastMedium
                  : t.colorBg.contrastPoor}
            </span>
            <span className="font-mono-code rounded-md bg-[var(--surface-2)] px-1.5 py-0.5 text-[11px] font-semibold text-[var(--text-muted)]">
              {contrast.ratio}:1
            </span>
          </div>

          {contrast.level !== "excellent" && (
            <button
              type="button"
              onClick={handleFixContrast}
              className="studio-btn inline-flex items-center gap-1.5 rounded-lg bg-[var(--accent)] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[var(--accent-hover)]"
            >
              <Wand2 className="h-3.5 w-3.5" />
              {t.colorBg.fixContrast}
            </button>
          )}
        </div>
      </div>

      {/* Studio Background Slider Carousel (24+ backgrounds) */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-3.5">
        <div className="mb-2.5 flex items-center justify-between">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            {t.preview.bgSlider} ({backgrounds.length})
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => scrollSlider(-1)}
              className="studio-btn flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)]"
              aria-label="Scroll left"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollSlider(1)}
              className="studio-btn flex h-7 w-7 items-center justify-center rounded-lg border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)]"
              aria-label="Scroll right"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div
          ref={sliderRef}
          className="no-scrollbar flex gap-2.5 overflow-x-auto pb-1 scroll-smooth"
        >
          {backgrounds.map((bg) => {
            const active = config.cardBgId === bg.id && config.cardBgType !== "image";
            return (
              <button
                key={bg.id}
                type="button"
                onClick={() =>
                  onChangeConfig(applyStudioBackgroundToConfig(bg, config), true)
                }
                title={bg.name}
                className={`studio-btn group relative flex h-12 w-12 shrink-0 flex-col items-center justify-center overflow-hidden rounded-xl border-2 transition-all ${
                  active
                    ? "border-[var(--accent)] ring-2 ring-[var(--accent-soft)] scale-[1.03]"
                    : "border-[var(--border)] hover:border-[var(--text-muted)]"
                } ${bg.type === "transparent" ? "checkerboard-bg" : ""}`}
                style={bg.type !== "transparent" ? { background: bg.cssValue } : undefined}
              >
                {bg.grain && (
                  <span className="grain-overlay pointer-events-none absolute inset-0" />
                )}
                {active && (
                  <span className="relative z-10 flex h-5 w-5 items-center justify-center rounded-full bg-[var(--accent)] text-white shadow-sm">
                    <Check className="h-3 w-3" />
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {/* Export Controls */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
            {t.preview.exportSize}
          </span>
          <div className="flex items-center gap-1.5">
            {EXPORT_SIZES.map((sz) => (
              <button
                key={sz}
                type="button"
                onClick={() => setExportSize(sz)}
                className={`studio-btn font-mono-code rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                  exportSize === sz
                    ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                    : "border-[var(--border)] bg-[var(--surface-2)] text-[var(--text-muted)] hover:text-[var(--text)]"
                }`}
              >
                {sz}px
              </button>
            ))}
          </div>
        </div>

        {/* Primary Format Buttons */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
          {(["png", "svg", "jpg", "webp"] as ExportFormat[]).map((fmt) => (
            <button
              key={fmt}
              type="button"
              disabled={exporting !== null}
              onClick={() => handleDownload(fmt)}
              className={`studio-btn flex items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold uppercase tracking-wide ${
                fmt === "png"
                  ? "bg-[var(--accent)] text-white hover:bg-[var(--accent-hover)] shadow-sm"
                  : "border border-[var(--border)] bg-[var(--surface-2)] text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)]"
              }`}
            >
              <Download className="h-3.5 w-3.5" />
              <span>{exporting === fmt ? "..." : fmt}</span>
            </button>
          ))}
        </div>

        {/* Secondary Actions: Copy PNG & Print */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={copying}
            onClick={handleCopyPng}
            className="studio-btn flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:bg-[var(--surface-2)]"
          >
            <Copy className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>{copying ? "..." : t.preview.copyPng}</span>
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="studio-btn flex items-center justify-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:bg-[var(--surface-2)]"
          >
            <Printer className="h-3.5 w-3.5 text-[var(--accent)]" />
            <span>{t.preview.print}</span>
          </button>
        </div>

        {/* Privacy guarantee badge */}
        <div className="flex items-center justify-center gap-1.5 pt-1 text-[11px] font-medium text-[var(--text-muted)]">
          <ShieldCheck className="h-3.5 w-3.5 text-[var(--success)]" />
          <span>{t.preview.privacyBadge}</span>
        </div>
      </div>
    </div>
  );
}
