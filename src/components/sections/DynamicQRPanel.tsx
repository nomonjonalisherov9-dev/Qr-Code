"use client";

import React, { useState } from "react";
import { Link2, ArrowRight, Info, Loader2, CheckCircle2 } from "lucide-react";
import { useApp } from "@/components/providers/AppContext";

interface DynamicQRPanelProps {
  supabaseReady: boolean;
  allowPublicDynamic: boolean;
  onUseShortUrl: (shortUrl: string) => void;
}

export function DynamicQRPanel({
  supabaseReady,
  allowPublicDynamic,
  onUseShortUrl,
}: DynamicQRPanelProps) {
  const { t, toast } = useApp();
  const [title, setTitle] = useState("");
  const [slug, setSlug] = useState("");
  const [targetUrl, setTargetUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [createdUrl, setCreatedUrl] = useState<string | null>(null);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetUrl.trim()) return;
    setLoading(true);
    try {
      const res = await fetch("/api/dynamic-links", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim() || "Dynamic QR",
          slug: slug.trim() || undefined,
          target_url: targetUrl.trim(),
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        toast(json.error || "Xatolik yuz berdi", "error");
        return;
      }
      const origin =
        process.env.NEXT_PUBLIC_SITE_URL ||
        (typeof window !== "undefined" ? window.location.origin : "");
      const fullShort = `${origin}/r/${json.data.slug}`;
      setCreatedUrl(fullShort);
      onUseShortUrl(fullShort);
      toast(t.dynamic.createdToast, "success");
      setTitle("");
      setSlug("");
      setTargetUrl("");
    } catch {
      toast("Tarmoq xatosi", "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <div className="text-center space-y-1.5">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
          <Link2 className="h-6 w-6" />
        </div>
        <h2 className="text-2xl font-extrabold tracking-tight text-[var(--text)]">
          {t.dynamic.title}
        </h2>
        <p className="text-sm text-[var(--text-muted)]">{t.dynamic.subtitle}</p>
      </div>

      {!supabaseReady || !allowPublicDynamic ? (
        <div className="flex items-start gap-3 rounded-2xl border border-[var(--border)] bg-[var(--surface)] p-5 text-sm text-[var(--text-muted)]">
          <Info className="h-5 w-5 shrink-0 text-[var(--accent)] mt-0.5" />
          <p>{t.dynamic.offlineNotice}</p>
        </div>
      ) : (
        <form
          onSubmit={handleCreate}
          className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-5 sm:p-6 space-y-4"
        >
          <h3 className="text-sm font-bold text-[var(--text)]">{t.dynamic.createTitle}</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="mb-1 block text-xs font-semibold">{t.dynamic.linkTitle}</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Kafe menyusi 2026"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-semibold">{t.dynamic.slug}</label>
              <input
                type="text"
                value={slug}
                onChange={(e) =>
                  setSlug(e.target.value.toLowerCase().replace(/[^a-z0-9-_]/g, ""))
                }
                placeholder="menu-2026"
                className="font-mono-code w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold">{t.dynamic.targetUrl}</label>
            <input
              type="url"
              required
              value={targetUrl}
              onChange={(e) => setTargetUrl(e.target.value)}
              placeholder="https://example.com/menu"
              className="font-mono-code w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="studio-btn inline-flex items-center gap-2 rounded-xl bg-[var(--accent)] px-5 py-2.5 text-xs font-bold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <ArrowRight className="h-4 w-4" />}
            {t.dynamic.createBtn}
          </button>

          {createdUrl && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-[var(--success)]/40 bg-[var(--success)]/5 p-3.5">
              <div className="flex items-center gap-2 text-xs font-semibold text-[var(--success)]">
                <CheckCircle2 className="h-4 w-4" />
                <span className="font-mono-code">{createdUrl}</span>
              </div>
              <button
                type="button"
                onClick={() => onUseShortUrl(createdUrl)}
                className="studio-btn rounded-lg bg-[var(--accent)] px-3 py-1.5 text-xs font-bold text-white"
              >
                {t.dynamic.useInQr}
              </button>
            </div>
          )}
        </form>
      )}
    </section>
  );
}
