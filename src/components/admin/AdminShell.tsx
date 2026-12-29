"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  BarChart3,
  HelpCircle,
  LayoutGrid,
  Link2,
  Lock,
  LogOut,
  Megaphone,
  Menu,
  MessageSquare,
  Moon,
  Palette,
  QrCode,
  Settings,
  ShieldAlert,
  Sun,
  X,
  Loader2,
} from "lucide-react";
import { useApp } from "@/components/providers/AppContext";
import { AdminDashboardSection } from "./AdminDashboardSection";
import { AdminCrudTable, AdminSettingsAndLogsSection } from "./AdminCrudModules";

type AdminSectionId =
  | "dashboard"
  | "templates"
  | "backgrounds"
  | "dynamic"
  | "announcements"
  | "faqs"
  | "feedback"
  | "settings";

interface AdminShellProps {
  initialAuthenticated: boolean;
  envConfigured: boolean;
  supabaseConfigured: boolean;
}

export function AdminShell({
  initialAuthenticated,
  envConfigured,
  supabaseConfigured,
}: AdminShellProps) {
  const { t, theme, toggleTheme, locale, setLocale, toast } = useApp();
  const [authenticated, setAuthenticated] = useState(initialAuthenticated);
  const [password, setPassword] = useState("");
  const [loggingIn, setLoggingIn] = useState(false);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [activeSection, setActiveSection] = useState<AdminSectionId>("dashboard");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError(null);
    setLoggingIn(true);
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ password }),
      });
      const json = await res.json();
      if (!res.ok) {
        setLoginError(json.error || "Kirish rad etildi.");
        return;
      }
      setAuthenticated(true);
      setPassword("");
      toast("Admin panelga xush kelibsiz!", "success");
    } catch {
      setLoginError("Tarmoq xatosi.");
    } finally {
      setLoggingIn(false);
    }
  };

  const handleLogout = async () => {
    await fetch("/api/admin/logout", { method: "POST" });
    setAuthenticated(false);
    toast("Tizimdan chiqildi.", "info");
  };

  if (!authenticated) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--bg)] p-4">
        <div className="w-full max-w-md rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-7 shadow-xl space-y-6">
          <div className="flex items-center justify-between">
            <Link
              href="/"
              className="studio-btn inline-flex items-center gap-1.5 text-xs font-bold text-[var(--text-muted)] hover:text-[var(--accent)]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              {t.admin.backToSite}
            </Link>
            <button
              type="button"
              onClick={toggleTheme}
              aria-label="Toggle theme"
              className="studio-btn rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2 text-[var(--text)]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>

          <div className="text-center space-y-2">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--accent-soft)] text-[var(--accent)]">
              <Lock className="h-6 w-6" />
            </div>
            <h1 className="text-xl font-extrabold text-[var(--text)]">
              {t.admin.loginTitle}
            </h1>
            <p className="text-xs text-[var(--text-muted)]">{t.admin.loginSubtitle}</p>
          </div>

          {!envConfigured && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-[var(--warning)]/40 bg-[var(--warning)]/10 p-3.5 text-xs text-[var(--text)]">
              <ShieldAlert className="h-4 w-4 shrink-0 text-[var(--warning)] mt-0.5" />
              <span>
                <code className="font-mono-code font-bold">ADMIN_PASSWORD</code> va{" "}
                <code className="font-mono-code font-bold">ADMIN_SESSION_SECRET</code>{" "}
                muhit o&apos;zgaruvchilari sozlanmagan (HTTP 503).
              </span>
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-[var(--text)]">
                {t.admin.passwordLabel}
              </label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-3 text-sm text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none"
              />
            </div>

            {loginError && (
              <p className="rounded-xl bg-[var(--danger)]/10 px-3 py-2 text-xs font-semibold text-[var(--danger)]">
                {loginError}
              </p>
            )}

            <button
              type="submit"
              disabled={loggingIn || !envConfigured}
              className="studio-btn flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-bold text-white hover:bg-[var(--accent-hover)] disabled:opacity-50"
            >
              {loggingIn && <Loader2 className="h-4 w-4 animate-spin" />}
              {t.admin.loginBtn}
            </button>
          </form>
        </div>
      </div>
    );
  }

  const navItems: Array<{
    id: AdminSectionId;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "dashboard", label: t.admin.sections.dashboard, icon: BarChart3 },
    { id: "templates", label: t.admin.sections.templates, icon: LayoutGrid },
    { id: "backgrounds", label: t.admin.sections.backgrounds, icon: Palette },
    { id: "dynamic", label: t.admin.sections.dynamic, icon: Link2 },
    { id: "announcements", label: t.admin.sections.announcements, icon: Megaphone },
    { id: "faqs", label: t.admin.sections.faqs, icon: HelpCircle },
    { id: "feedback", label: t.admin.sections.feedback, icon: MessageSquare },
    { id: "settings", label: t.admin.sections.settings, icon: Settings },
  ];

  const SidebarContent = (
    <div className="flex h-full flex-col justify-between p-4">
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--accent)] text-white">
              <QrCode className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-extrabold text-[var(--text)]">QRCraft</p>
              <p className="font-mono-code text-[10px] font-bold text-[var(--accent)]">
                ADMIN PANEL
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setDrawerOpen(false)}
            className="lg:hidden rounded-lg p-1 text-[var(--text-muted)]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeSection === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveSection(item.id);
                  setDrawerOpen(false);
                }}
                className={`studio-btn flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-xs font-bold ${
                  active
                    ? "bg-[var(--accent-soft)] text-[var(--accent)] border border-[var(--accent)]/30"
                    : "text-[var(--text-muted)] hover:bg-[var(--surface-2)] hover:text-[var(--text)] border border-transparent"
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="space-y-2 border-t border-[var(--border)] pt-4">
        <Link
          href="/"
          className="studio-btn flex w-full items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs font-bold text-[var(--text)]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {t.admin.backToSite}
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="studio-btn flex w-full items-center gap-2 rounded-xl border border-[var(--danger)]/30 bg-[var(--danger)]/10 px-3 py-2 text-xs font-bold text-[var(--danger)]"
        >
          <LogOut className="h-3.5 w-3.5" />
          {t.admin.logout}
        </button>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-[var(--bg)] text-[var(--text)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] sticky top-0 h-screen">
        {SidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden bg-black/50 backdrop-blur-xs"
          onClick={() => setDrawerOpen(false)}
        >
          <aside
            className="h-full w-64 border-r border-[var(--border)] bg-[var(--surface)]"
            onClick={(e) => e.stopPropagation()}
          >
            {SidebarContent}
          </aside>
        </div>
      )}

      {/* Main Panel */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-[var(--border)] bg-[var(--surface)]/85 px-4 py-3 backdrop-blur-md sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              className="lg:hidden studio-btn rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-2"
            >
              <Menu className="h-4 w-4" />
            </button>
            <span className="text-sm font-extrabold text-[var(--text)]">
              {navItems.find((x) => x.id === activeSection)?.label}
            </span>
            {!supabaseConfigured && (
              <span className="rounded-md bg-[var(--warning)]/15 px-2 py-0.5 text-[10px] font-bold text-[var(--warning)]">
                Supabase offline
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            <div className="flex rounded-xl border border-[var(--border)] bg-[var(--surface-2)] p-0.5">
              {(["uz", "ru", "en"] as const).map((loc) => (
                <button
                  key={loc}
                  type="button"
                  onClick={() => setLocale(loc)}
                  className={`studio-btn rounded-lg px-2 py-1 text-[11px] font-bold uppercase ${
                    locale === loc
                      ? "bg-[var(--surface)] text-[var(--accent)]"
                      : "text-[var(--text-muted)]"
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
              className="studio-btn flex h-9 w-9 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--surface-2)]"
            >
              {theme === "dark" ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-6xl w-full mx-auto">
          {activeSection === "dashboard" && <AdminDashboardSection />}
          {activeSection === "templates" && (
            <AdminCrudTable resource="templates" title={t.admin.sections.templates} />
          )}
          {activeSection === "backgrounds" && (
            <AdminCrudTable resource="backgrounds" title={t.admin.sections.backgrounds} />
          )}
          {activeSection === "dynamic" && (
            <AdminCrudTable resource="dynamic-links" title={t.admin.sections.dynamic} />
          )}
          {activeSection === "announcements" && (
            <AdminCrudTable resource="announcements" title={t.admin.sections.announcements} />
          )}
          {activeSection === "faqs" && (
            <AdminCrudTable resource="faqs" title={t.admin.sections.faqs} />
          )}
          {activeSection === "feedback" && (
            <AdminCrudTable resource="feedback" title={t.admin.sections.feedback} />
          )}
          {activeSection === "settings" && <AdminSettingsAndLogsSection />}
        </main>
      </div>
    </div>
  );
}
