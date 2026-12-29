"use client";

import React, { useMemo, useRef, useState } from "react";
import { Archive, FileSpreadsheet, Layers, Loader2 } from "lucide-react";
import type { QRConfig } from "@/types/qr";
import { downloadBlob, generateQRBlobForBulk } from "@/lib/qr-export";
import { useApp } from "@/components/providers/AppContext";

interface BulkQRPanelProps {
  config: QRConfig;
  logoDataUrl: string | null;
  customBgImageUrl: string | null;
}

export function BulkQRPanel({
  config,
  logoDataUrl,
  customBgImageUrl,
}: BulkQRPanelProps) {
  const { t, toast, trackEvent } = useApp();
  const [rawLines, setRawLines] = useState(
    "product-1,https://qrcraft.studio/p/1\nproduct-2,https://qrcraft.studio/p/2\ntelegram,https://t.me/nomonjon_alisherov"
  );
  const [format, setFormat] = useState<"png" | "svg">("png");
  const [progress, setProgress] = useState(0);
  const [generating, setGenerating] = useState(false);
  const csvRef = useRef<HTMLInputElement | null>(null);

  const parsedItems = useMemo(() => {
    return rawLines
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean)
      .slice(0, 100)
      .map((line, idx) => {
        const commaIdx = line.indexOf(",");
        if (commaIdx > 0 && commaIdx < line.length - 1) {
          const name = line
            .slice(0, commaIdx)
            .trim()
            .replace(/[^a-zA-Z0-9_-]/g, "_");
          const value = line.slice(commaIdx + 1).trim();
          return { name: name || `qr-${idx + 1}`, value };
        }
        return { name: `qr-${idx + 1}`, value: line };
      });
  }, [rawLines]);

  const handleCsvUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setRawLines(reader.result);
      }
    };
    reader.readAsText(file);
  };

  const handleGenerateZip = async () => {
    if (parsedItems.length === 0) {
      toast(t.bulk.emptyError, "warning");
      return;
    }
    setGenerating(true);
    setProgress(0);

    try {
      const { default: JSZip } = await import("jszip");
      const zip = new JSZip();

      for (let i = 0; i < parsedItems.length; i++) {
        const item = parsedItems[i];
        const blob = await generateQRBlobForBulk(
          config,
          item.value,
          logoDataUrl,
          customBgImageUrl,
          format,
          1024
        );
        zip.file(`${item.name}.${format}`, blob);
        setProgress(Math.round(((i + 1) / parsedItems.length) * 100));
      }

      const zipBlob = await zip.generateAsync({ type: "blob" });
      downloadBlob(zipBlob, `qrcraft-bulk-${parsedItems.length}-${format}.zip`);
      trackEvent("bulk_export", {
        qrType: "bulk",
        exportFormat: `${format}-zip`,
      });
      toast(t.bulk.doneToast, "success");
    } catch {
      toast("ZIP export error", "error");
    } finally {
      setGenerating(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div className="text-center space-y-1.5">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <Layers className="h-6 w-6" />
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
          {t.bulk.title}
        </h2>
        <p className="text-sm text-[var(--text-muted)]">{t.bulk.subtitle}</p>
      </div>

      <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label className="text-xs font-bold text-[var(--text)]">
            {t.bulk.inputLabel}
          </label>
          <div>
            <input
              ref={csvRef}
              type="file"
              accept=".csv,.txt"
              className="hidden"
              onChange={(e) => handleCsvUpload(e.target.files?.[0])}
            />
            <button
              type="button"
              onClick={() => csvRef.current?.click()}
              className="studio-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)]"
            >
              <FileSpreadsheet className="h-3.5 w-3.5 text-[var(--accent)]" />
              {t.bulk.uploadCsv}
            </button>
          </div>
        </div>

        <textarea
          rows={7}
          value={rawLines}
          onChange={(e) => setRawLines(e.target.value)}
          placeholder={t.bulk.placeholder}
          className="font-mono-code w-full rounded-2xl border border-[var(--border)] bg-[var(--surface-2)] p-4 text-xs text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
        />

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-3">
            <span className="font-mono-code rounded-lg border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1 text-xs font-semibold text-[var(--text)]">
              {t.bulk.countLabel}: {parsedItems.length}
            </span>
            <div className="flex rounded-lg border border-[var(--border)] bg-[var(--surface-2)] p-0.5">
              {(["png", "svg"] as const).map((fmt) => (
                <button
                  key={fmt}
                  type="button"
                  onClick={() => setFormat(fmt)}
                  className={`studio-btn rounded-md px-2.5 py-1 text-xs font-bold uppercase ${
                    format === fmt
                      ? "bg-[var(--accent)] text-white"
                      : "text-[var(--text-muted)]"
                  }`}
                >
                  {fmt}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={generating || parsedItems.length === 0}
            onClick={handleGenerateZip}
            className="studio-btn inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Archive className="h-4 w-4" />
            )}
            <span>
              {generating ? `${t.bulk.generating} (${progress}%)` : t.bulk.generateZip}
            </span>
          </button>
        </div>

        {generating && (
          <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--surface-2)]">
            <div
              className="h-full bg-[var(--accent)] transition-all duration-200"
              style={{ width: `${progress}%` }}
            />
          </div>
        )}
      </div>
    </section>
  );
}
