"use client";

import React, { useState } from "react";
import {
  BookmarkPlus,
  ChevronDown,
  Clock,
  FolderOpen,
  HelpCircle,
  Trash2,
} from "lucide-react";
import type { QRHistoryItem } from "@/types/qr";
import type { FAQRecord } from "@/types/admin";
import { useApp } from "@/components/providers/AppContext";

interface HistoryPanelProps {
  history: QRHistoryItem[];
  onSaveCurrent: () => void;
  onLoadItem: (item: QRHistoryItem) => void;
  onDeleteItem: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryPanel({
  history,
  onSaveCurrent,
  onLoadItem,
  onDeleteItem,
  onClearAll,
}: HistoryPanelProps) {
  const { t, confirm } = useApp();

  return (
    <section className="mx-auto max-w-4xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
            {t.history.title}
          </h2>
          <p className="mt-1 text-sm text-[var(--text-muted)]">{t.history.subtitle}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onSaveCurrent}
            className="studio-btn inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
          >
            <BookmarkPlus className="h-4 w-4" />
            {t.history.saveCurrent}
          </button>
          {history.length > 0 && (
            <button
              type="button"
              onClick={async () => {
                const ok = await confirm({
                  message: t.modal.deleteConfirm,
                  danger: true,
                });
                if (ok) onClearAll();
              }}
              className="studio-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-semibold text-[var(--danger)] hover:border-[var(--danger)]"
            >
              <Trash2 className="h-3.5 w-3.5" />
              {t.history.clearAll}
            </button>
          )}
        </div>
      </div>

      {history.length === 0 ? (
        <div className="rounded-3xl border border-dashed border-[var(--border)] bg-[var(--surface)] p-12 text-center">
          <Clock className="mx-auto h-9 w-9 text-[var(--text-muted)] opacity-50" />
          <p className="mt-3 text-sm font-medium text-[var(--text-muted)]">
            {t.history.empty}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {history.map((item) => (
            <div
              key={item.id}
              className="studio-card studio-card-hover flex flex-col justify-between rounded-2xl p-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="rounded-md bg-[var(--accent-soft)] px-2 py-0.5 text-[10px] font-bold uppercase text-[var(--accent)]">
                    {item.contentType}
                  </span>
                  <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[var(--border)]"
                    style={{
                      background:
                        item.config.cardBgType === "transparent"
                          ? "#FFFFFF"
                          : item.config.cardBgColor,
                    }}
                  >
                    <span
                      className="h-4 w-4 rounded-xs"
                      style={{ background: item.config.fgColor }}
                    />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-xs font-bold text-[var(--text)]">
                      {item.label}
                    </p>
                    <p className="font-mono-code truncate text-[11px] text-[var(--text-muted)]">
                      {item.encodedPreview}
                    </p>
                  </div>
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-[var(--border)] pt-3">
                <button
                  type="button"
                  onClick={() => onLoadItem(item)}
                  className="studio-btn inline-flex items-center gap-1.5 text-xs font-bold text-[var(--accent)]"
                >
                  <FolderOpen className="h-3.5 w-3.5" />
                  {t.history.load}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(item.id)}
                  className="studio-btn rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--danger)]"
                  aria-label={t.history.delete}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}

export function FAQSection({ faqs }: { faqs: FAQRecord[] }) {
  const { locale, t } = useApp();
  const [openId, setOpenId] = useState<string | null>(faqs[0]?.id ?? null);

  return (
    <section className="mx-auto max-w-3xl space-y-6">
      <div className="text-center space-y-1.5">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <HelpCircle className="h-6 w-6" />
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
          {t.faq.title}
        </h2>
        <p className="text-sm text-[var(--text-muted)]">{t.faq.subtitle}</p>
      </div>

      <div className="space-y-2.5">
        {faqs.map((faq) => {
          const q =
            locale === "ru"
              ? faq.question_ru
              : locale === "en"
                ? faq.question_en
                : faq.question_uz;
          const a =
            locale === "ru"
              ? faq.answer_ru
              : locale === "en"
                ? faq.answer_en
                : faq.answer_uz;
          const open = openId === faq.id;

          return (
            <div
              key={faq.id}
              className="studio-card overflow-hidden rounded-2xl transition-colors"
            >
              <button
                type="button"
                onClick={() => setOpenId(open ? null : faq.id)}
                className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left hover:bg-[var(--surface-2)]/50 transition-colors"
              >
                <span className="text-sm font-bold text-[var(--text)]">{q}</span>
                <ChevronDown
                  className={`h-4 w-4 shrink-0 text-[var(--text-muted)] transition-transform duration-200 ${
                    open ? "rotate-180 text-[var(--accent)]" : ""
                  }`}
                />
              </button>
              {open && (
                <div className="border-t border-[var(--border)] px-5 py-4 text-sm leading-relaxed text-[var(--text-muted)]">
                  {a}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
