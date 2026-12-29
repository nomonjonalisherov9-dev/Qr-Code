"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  MessageSquarePlus,
  QrCode,
  Send,
  Shield,
  UserCheck,
  X,
  Loader2,
  ArrowUpRight,
} from "lucide-react";
import type { SiteSettingsRecord } from "@/types/admin";
import { useApp } from "@/components/providers/AppContext";

interface StudioFooterProps {
  settings: SiteSettingsRecord;
}

export function StudioFooter({ settings }: StudioFooterProps) {
  const { t, toast } = useApp();
  const [feedbackOpen, setFeedbackOpen] = useState(false);
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleFeedbackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !message.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: name.trim(),
          contact: contact.trim(),
          subject: subject.trim() || "Umumiy murojaat",
          message: message.trim(),
        }),
      });
      if (res.ok) {
        toast(t.feedback.sentToast, "success");
        setFeedbackOpen(false);
        setName("");
        setContact("");
        setSubject("");
        setMessage("");
      } else {
        toast(t.feedback.errorToast, "error");
      }
    } catch {
      toast(t.feedback.errorToast, "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <footer className="mt-16 border-t border-[var(--border)] bg-[var(--surface)]/90 backdrop-blur-sm">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
            {/* Brand & Copyright */}
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--accent)] text-white shadow-xs">
                <QrCode className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-base font-extrabold tracking-tight text-[var(--text)]">
                    {settings.site_name || "QRCraft"}
                  </span>
                  <span className="font-mono-code rounded-md bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                    STUDIO
                  </span>
                </div>
                <p className="text-xs text-[var(--text-muted)]">
                  © {new Date().getFullYear()} {settings.site_name || "QRCraft"}. {t.footer.rights}
                </p>
              </div>
            </div>

            {/* Modern Pill / Outlined Hover-Transform Action Buttons */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Author Badge Pill */}
              <div className="studio-btn inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface-2)]/80 px-4 py-2 text-xs font-semibold text-[var(--text)] hover:border-[var(--accent)] hover:shadow-sm">
                <UserCheck className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span className="text-[var(--text-muted)]">{t.footer.authorLabel}</span>
                <span className="font-bold text-[var(--text)]">
                  {settings.footer_author || "No'monjon Alisherov"}
                </span>
              </div>

              {/* Telegram Channel Button */}
              <a
                href={settings.footer_telegram_url || "https://t.me/nomonjon_alisherov"}
                target="_blank"
                rel="noopener noreferrer"
                className="studio-btn group inline-flex items-center gap-2 rounded-full border border-[var(--accent)]/40 bg-[var(--accent-soft)] px-4 py-2 text-xs font-bold text-[var(--accent)] hover:bg-[var(--accent)] hover:text-white hover:shadow-md"
              >
                <Send className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                <span>{settings.footer_telegram_handle || "@nomonjon_alisherov"}</span>
                <ArrowUpRight className="h-3.5 w-3.5 opacity-75" />
              </a>

              {/* Feedback Modal Button */}
              <button
                type="button"
                onClick={() => setFeedbackOpen(true)}
                className="studio-btn inline-flex items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--surface)] px-4 py-2 text-xs font-bold text-[var(--text)] hover:border-[var(--accent)] hover:text-[var(--accent)] hover:shadow-sm"
              >
                <MessageSquarePlus className="h-3.5 w-3.5 text-[var(--accent)]" />
                <span>{t.footer.feedbackBtn}</span>
              </button>

              {/* Admin Panel Button — ONLY in Footer! */}
              <Link
                href="/admin"
                className="studio-btn inline-flex items-center gap-1.5 rounded-full border border-[var(--border)] bg-[var(--surface-2)]/70 px-3.5 py-2 text-xs font-semibold text-[var(--text-muted)] hover:border-[var(--text)] hover:text-[var(--text)]"
              >
                <Shield className="h-3.5 w-3.5" />
                <span>{t.footer.adminBtn}</span>
              </Link>
            </div>
          </div>
        </div>
      </footer>

      {/* Feedback Modal */}
      {feedbackOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setFeedbackOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.feedback.title}
            className="w-full max-w-lg rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-lg font-extrabold text-[var(--text)]">
                  {t.feedback.title}
                </h3>
                <p className="mt-1 text-xs text-[var(--text-muted)]">
                  {t.feedback.subtitle}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setFeedbackOpen(false)}
                className="studio-btn rounded-xl p-1.5 text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)]"
                aria-label="Close"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleFeedbackSubmit} className="mt-5 space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-semibold">{t.feedback.name}</label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold">
                    {t.feedback.contact}
                  </label>
                  <input
                    type="text"
                    value={contact}
                    onChange={(e) => setContact(e.target.value)}
                    placeholder="@username / email"
                    className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">{t.feedback.subject}</label>
                <input
                  type="text"
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold">{t.feedback.message}</label>
                <textarea
                  rows={4}
                  required
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setFeedbackOpen(false)}
                  className="studio-btn rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-xs font-bold text-[var(--text)]"
                >
                  {t.modal.cancel}
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="studio-btn inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
                >
                  {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  {t.feedback.send}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}
