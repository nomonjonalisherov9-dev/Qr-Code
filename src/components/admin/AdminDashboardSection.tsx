"use client";

import React, { useEffect, useState } from "react";
import {
  Activity,
  Copy,
  Download,
  Eye,
  Link2,
  QrCode,
  RefreshCw,
  TrendingUp,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import type { AnalyticsSummary } from "@/types/admin";

const CHART_COLORS = ["#0D9488", "#D97706", "#0284C7", "#16A34A", "#64748B", "#DC2626"];

export function AdminDashboardSection() {
  const [data, setData] = useState<AnalyticsSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/analytics");
      if (res.ok) {
        const json = await res.json();
        setData(json.data);
        setOffline(Boolean(json.offline));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (loading && !data) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <div
            key={i}
            className="h-28 animate-pulse rounded-2xl border border-[var(--border)] bg-[var(--surface)]"
          />
        ))}
      </div>
    );
  }

  const summary = data ?? {
    totals: { visits: 0, qrGenerated: 0, downloads: 0, copies: 0, dynamicScans: 0 },
    growth: { today: 0, week: 0, month: 0 },
    dailySeries: [],
    topTypes: [],
    exportFormats: [],
    recentEvents: [],
  };

  const kpis = [
    { label: "Jami tashriflar", value: summary.totals.visits, icon: Eye, color: "text-[var(--accent)]" },
    { label: "Yaratilgan QR", value: summary.totals.qrGenerated, icon: QrCode, color: "text-[var(--accent)]" },
    { label: "Yuklab olingan", value: summary.totals.downloads, icon: Download, color: "text-[var(--success)]" },
    { label: "Nusxalangan", value: summary.totals.copies, icon: Copy, color: "text-[var(--accent-2)]" },
    { label: "Dinamik skanerlar", value: summary.totals.dynamicScans, icon: Link2, color: "text-[var(--accent)]" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[var(--text)]">
            Dashboard & Statistika
          </h2>
          <p className="text-xs text-[var(--text-muted)]">
            {offline
              ? "Supabase ulanmagan — ulanishdan so'ng real statistika ko'rinadi."
              : "Oxirgi 60 kunlik real vaqt statistikasi"}
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          className="studio-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3.5 py-2 text-xs font-bold text-[var(--text)] hover:border-[var(--accent)]"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          Yangilash
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3.5">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="studio-card rounded-2xl p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-[var(--text-muted)]">
                  {k.label}
                </span>
                <Icon className={`h-4 w-4 ${k.color}`} />
              </div>
              <p className="font-mono-code text-2xl font-extrabold text-[var(--text)]">
                {k.value.toLocaleString()}
              </p>
            </div>
          );
        })}
      </div>

      {/* Growth Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {[
          { label: "Bugungi o'sish", val: summary.growth.today },
          { label: "Haftalik o'sish", val: summary.growth.week },
          { label: "Oylik o'sish", val: summary.growth.month },
        ].map((g) => (
          <div
            key={g.label}
            className="studio-card flex items-center justify-between rounded-2xl px-4 py-3"
          >
            <div className="flex items-center gap-2 text-xs font-semibold text-[var(--text-muted)]">
              <TrendingUp className="h-4 w-4 text-[var(--accent)]" />
              <span>{g.label}</span>
            </div>
            <span
              className={`font-mono-code rounded-lg px-2 py-0.5 text-xs font-bold ${
                g.val >= 0
                  ? "bg-[var(--success)]/15 text-[var(--success)]"
                  : "bg-[var(--danger)]/15 text-[var(--danger)]"
              }`}
            >
              {g.val >= 0 ? `+${g.val}%` : `${g.val}%`}
            </span>
          </div>
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        {/* 14-day Area Chart */}
        <div className="studio-card rounded-2xl p-5 lg:col-span-2">
          <h3 className="mb-4 text-sm font-bold text-[var(--text)]">
            Kunlik dinamika (14 kun)
          </h3>
          <div className="h-64 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={summary.dailySeries}>
                <defs>
                  <linearGradient id="visitGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0D9488" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                  </linearGradient>
                  <linearGradient id="dlGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#D97706" stopOpacity={0.28} />
                    <stop offset="95%" stopColor="#D97706" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                <XAxis dataKey="date" tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: "var(--surface)",
                    borderColor: "var(--border)",
                    borderRadius: "12px",
                    fontSize: "12px",
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="visits"
                  name="Tashriflar"
                  stroke="#0D9488"
                  fill="url(#visitGrad)"
                  strokeWidth={2}
                />
                <Area
                  type="monotone"
                  dataKey="downloads"
                  name="Yuklab olish"
                  stroke="#D97706"
                  fill="url(#dlGrad)"
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Export Formats Donut */}
        <div className="studio-card rounded-2xl p-5">
          <h3 className="mb-4 text-sm font-bold text-[var(--text)]">
            Eksport formatlari
          </h3>
          <div className="h-64 w-full">
            {summary.exportFormats.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
                Hali ma&apos;lumot yo&apos;q
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={summary.exportFormats}
                    dataKey="count"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    innerRadius={48}
                    outerRadius={80}
                    paddingAngle={4}
                  >
                    {summary.exportFormats.map((_, idx) => (
                      <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      {/* Top QR Types + Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="studio-card rounded-2xl p-5">
          <h3 className="mb-4 text-sm font-bold text-[var(--text)]">
            Eng mashhur QR turlari
          </h3>
          <div className="h-56 w-full">
            {summary.topTypes.length === 0 ? (
              <div className="flex h-full items-center justify-center text-xs text-[var(--text-muted)]">
                Hali ma&apos;lumot yo&apos;q
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={summary.topTypes}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                  <YAxis tick={{ fontSize: 11, fill: "var(--text-muted)" }} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#0D9488" radius={[8, 8, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="studio-card rounded-2xl p-5">
          <div className="mb-3 flex items-center gap-2">
            <Activity className="h-4 w-4 text-[var(--accent)]" />
            <h3 className="text-sm font-bold text-[var(--text)]">Oxirgi faollik</h3>
          </div>
          <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
            {summary.recentEvents.length === 0 ? (
              <p className="text-xs text-[var(--text-muted)] py-8 text-center">
                Hali hodisalar qayd etilmagan.
              </p>
            ) : (
              summary.recentEvents.map((ev) => (
                <div
                  key={ev.id}
                  className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/60 px-3 py-2 text-xs"
                >
                  <div className="flex items-center gap-2">
                    <span className="font-mono-code rounded bg-[var(--accent-soft)] px-1.5 py-0.5 text-[10px] font-bold text-[var(--accent)]">
                      {ev.event_type}
                    </span>
                    <span className="font-semibold text-[var(--text)]">
                      {ev.qr_type || ev.export_format || "studio"}
                    </span>
                  </div>
                  <span className="font-mono-code text-[10px] text-[var(--text-muted)]">
                    {new Date(ev.created_at).toLocaleString()}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
