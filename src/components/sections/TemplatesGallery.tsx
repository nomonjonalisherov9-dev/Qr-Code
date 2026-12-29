"use client";

import React, { useMemo, useState } from "react";
import { Sparkles, Check, ArrowUpRight, QrCode } from "lucide-react";
import type { QRTemplateItem } from "@/types/qr";
import { useApp } from "@/components/providers/AppContext";

interface TemplatesGalleryProps {
  templates: QRTemplateItem[];
  onApplyTemplate: (template: QRTemplateItem) => void;
}

const CATEGORIES = [
  "all",
  "business",
  "cafe",
  "wifi",
  "telegram",
  "social",
  "minimal",
] as const;

export function TemplatesGallery({
  templates,
  onApplyTemplate,
}: TemplatesGalleryProps) {
  const { t } = useApp();
  const [category, setCategory] = useState<(typeof CATEGORIES)[number]>("all");

  const filtered = useMemo(() => {
    if (category === "all") return templates;
    return templates.filter((item) => item.category === category);
  }, [templates, category]);

  return (
    <section className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
            {t.templates.title}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{t.templates.subtitle}</p>
        </div>

        <div className="no-scrollbar flex items-center gap-1.5 overflow-x-auto pb-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`studio-btn rounded-xl border px-3 py-1.5 text-xs font-bold whitespace-nowrap ${
                category === cat
                  ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:text-[var(--text)]"
              }`}
            >
              {t.templates[cat]}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filtered.map((tpl) => {
          const bgStyle =
            tpl.config.cardBgType === "transparent"
              ? undefined
              : tpl.config.cardBgCss || tpl.config.cardBgColor || "#FFFFFF";
          const fgColor = tpl.config.fgColor || "#0F1412";

          return (
            <div
              key={tpl.id}
              onClick={() => onApplyTemplate(tpl)}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  onApplyTemplate(tpl);
                }
              }}
              className="studio-card studio-card-hover group flex flex-col overflow-hidden rounded-2xl p-4 text-left"
            >
              {/* Visual Mini Swatch */}
              <div
                className={`relative mb-3.5 flex h-36 items-center justify-center rounded-xl border border-[var(--border)] overflow-hidden ${
                  tpl.config.cardBgType === "transparent" ? "checkerboard-bg" : ""
                }`}
                style={bgStyle ? { background: bgStyle } : undefined}
              >
                {tpl.isFeatured && (
                  <span className="absolute left-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-[var(--accent-2)] px-2 py-0.5 text-[10px] font-bold text-white shadow-xs">
                    <Sparkles className="h-2.5 w-2.5" />
                    {t.templates.featured}
                  </span>
                )}
                <div
                  className="flex flex-col items-center justify-center rounded-xl p-3 transition-transform duration-300 group-hover:scale-105"
                  style={{
                    color: fgColor,
                    border:
                      tpl.config.frameStyle && tpl.config.frameStyle !== "none"
                        ? `2px solid ${tpl.config.frameColor || fgColor}`
                        : "none",
                  }}
                >
                  <QrCode className="h-14 w-14" strokeWidth={1.75} />
                  {tpl.config.frameText && tpl.config.frameStyle !== "none" && (
                    <span
                      className="mt-1.5 rounded-full px-2.5 py-0.5 text-[9px] font-extrabold tracking-wider"
                      style={{
                        backgroundColor: tpl.config.frameColor || fgColor,
                        color: tpl.config.frameTextColor || "#FFFFFF",
                      }}
                    >
                      {tpl.config.frameText}
                    </span>
                  )}
                </div>
              </div>

              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-sm font-bold text-[var(--text)]">{tpl.name}</h3>
                  <span className="rounded-md bg-[var(--surface-2)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--text-muted)]">
                    {t.templates[tpl.category]}
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)] line-clamp-2">
                  {tpl.description}
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3 text-xs font-bold text-[var(--accent)]">
                <span className="inline-flex items-center gap-1">
                  <Check className="h-3.5 w-3.5" />
                  {t.templates.apply}
                </span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
