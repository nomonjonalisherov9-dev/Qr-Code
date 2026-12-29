"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Check,
  Copy,
  Download,
  Edit3,
  Plus,
  Search,
  Trash2,
  X,
  ArrowUpDown,
  ChevronLeft,
  ChevronRight,
  Save,
  QrCode,
  ShieldAlert,
} from "lucide-react";
import { useApp } from "@/components/providers/AppContext";
import { DEFAULT_SITE_SETTINGS } from "@/lib/fallback-data";
import type { SiteSettingsRecord } from "@/types/admin";

type CrudResource =
  | "templates"
  | "backgrounds"
  | "dynamic-links"
  | "announcements"
  | "faqs"
  | "feedback"
  | "audit-logs";

function exportTableData(rows: Record<string, unknown>[], filename: string, fmt: "json" | "csv") {
  let blob: Blob;
  if (fmt === "json") {
    blob = new Blob([JSON.stringify(rows, null, 2)], { type: "application/json" });
  } else {
    const keys = rows.length ? Object.keys(rows[0]) : [];
    const header = keys.join(",");
    const lines = rows.map((r) =>
      keys
        .map((k) => {
          const val = r[k];
          const str = typeof val === "object" && val !== null ? JSON.stringify(val) : String(val ?? "");
          return `"${str.replace(/"/g, '""')}"`;
        })
        .join(",")
    );
    blob = new Blob([[header, ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `${filename}.${fmt}`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

interface AdminCrudTableProps {
  resource: CrudResource;
  title: string;
}

export function AdminCrudTable({ resource, title }: AdminCrudTableProps) {
  const { toast, confirm } = useApp();
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [sortAsc, setSortAsc] = useState(false);
  const [page, setPage] = useState(1);
  const pageSize = 10;

  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingRow, setEditingRow] = useState<Record<string, unknown> | null>(null);
  const [formState, setFormState] = useState<Record<string, unknown>>({});

  const loadRows = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/admin/${resource}`);
      const json = await res.json();
      setRows(json.data ?? []);
      setOffline(Boolean(json.offline));
      setSelectedIds([]);
    } catch {
      toast("Ma'lumotlarni yuklab bo'lmadi", "error");
    } finally {
      setLoading(false);
    }
  }, [resource, toast]);

  useEffect(() => {
    loadRows();
  }, [loadRows]);

  const filtered = useMemo(() => {
    let list = [...rows];
    const q = search.trim().toLowerCase();
    if (q) {
      list = list.filter((r) => JSON.stringify(r).toLowerCase().includes(q));
    }
    if (statusFilter !== "all") {
      if (resource === "feedback") {
        list = list.filter((r) => r.status === statusFilter);
      } else {
        list = list.filter((r) =>
          statusFilter === "active" ? r.is_active === true : r.is_active === false
        );
      }
    }
    if (categoryFilter !== "all") {
      list = list.filter((r) => (r.category ?? r.type ?? r.action) === categoryFilter);
    }
    if (sortAsc) {
      list.reverse();
    }
    return list;
  }, [rows, search, statusFilter, categoryFilter, sortAsc, resource]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paginated = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openCreateModal = () => {
    setEditingRow(null);
    if (resource === "templates") {
      setFormState({
        name: "",
        description: "",
        category: "business",
        sort_order: rows.length + 1,
        is_featured: false,
        is_active: true,
        fgColor: "#0F1412",
        fgColor2: "#0D9488",
        fgType: "solid",
        dotType: "rounded",
        cardBgColor: "#FFFFFF",
        frameStyle: "bottom-banner",
        frameText: "SKANERLANG",
        frameColor: "#0D9488",
        frameTextColor: "#FFFFFF",
      });
    } else if (resource === "backgrounds") {
      setFormState({
        name: "",
        category: "gradient",
        type: "linear",
        color1: "#EAF5F2",
        color2: "#CBE5DD",
        color3: "",
        angle: 135,
        css_value: "linear-gradient(135deg, #EAF5F2 0%, #CBE5DD 100%)",
        grain: false,
        is_dark_surface: false,
        recommended_fg: "#0F1412",
        sort_order: rows.length + 1,
        is_active: true,
      });
    } else if (resource === "dynamic-links") {
      setFormState({
        title: "",
        slug: "",
        target_url: "https://",
        is_active: true,
        expires_at: "",
      });
    } else if (resource === "announcements") {
      setFormState({
        title_uz: "",
        title_ru: "",
        title_en: "",
        message_uz: "",
        message_ru: "",
        message_en: "",
        type: "info",
        cta_label_uz: "",
        cta_label_ru: "",
        cta_label_en: "",
        cta_url: "",
        starts_at: "",
        ends_at: "",
        is_active: true,
      });
    } else if (resource === "faqs") {
      setFormState({
        question_uz: "",
        question_ru: "",
        question_en: "",
        answer_uz: "",
        answer_ru: "",
        answer_en: "",
        sort_order: rows.length + 1,
        is_active: true,
      });
    }
    setModalOpen(true);
  };

  const openEditModal = (row: Record<string, unknown>) => {
    setEditingRow(row);
    if (resource === "templates") {
      const cfg = (row.config as Record<string, unknown>) ?? {};
      setFormState({
        ...row,
        fgColor: cfg.fgColor ?? "#0F1412",
        fgColor2: cfg.fgColor2 ?? "#0D9488",
        fgType: cfg.fgType ?? "solid",
        dotType: cfg.dotType ?? "rounded",
        cardBgColor: cfg.cardBgColor ?? "#FFFFFF",
        frameStyle: cfg.frameStyle ?? "none",
        frameText: cfg.frameText ?? "SKANERLANG",
        frameColor: cfg.frameColor ?? "#0F1412",
        frameTextColor: cfg.frameTextColor ?? "#FFFFFF",
      });
    } else {
      setFormState({ ...row });
    }
    setModalOpen(true);
  };

  const handleSaveModal = async (e: React.FormEvent) => {
    e.preventDefault();
    let payload: Record<string, unknown> = { ...formState };

    if (resource === "templates") {
      payload = {
        id: editingRow?.id,
        name: formState.name,
        description: formState.description,
        category: formState.category,
        sort_order: Number(formState.sort_order) || 0,
        is_featured: Boolean(formState.is_featured),
        is_active: Boolean(formState.is_active),
        config: {
          fgType: formState.fgType,
          fgColor: formState.fgColor,
          fgColor2: formState.fgColor2,
          dotType: formState.dotType,
          cardBgType: "solid",
          cardBgColor: formState.cardBgColor,
          cardBgCss: formState.cardBgColor,
          frameStyle: formState.frameStyle,
          frameText: formState.frameText,
          frameColor: formState.frameColor,
          frameTextColor: formState.frameTextColor,
        },
      };
    } else if (resource === "backgrounds") {
      const type = String(formState.type || "solid");
      const c1 = String(formState.color1 || "#FFFFFF");
      const c2 = String(formState.color2 || "");
      const angle = Number(formState.angle) || 135;
      const autoCss =
        String(formState.css_value || "").trim() ||
        (type === "linear"
          ? `linear-gradient(${angle}deg, ${c1} 0%, ${c2 || c1} 100%)`
          : type === "radial"
            ? `radial-gradient(circle, ${c1} 0%, ${c2 || c1} 100%)`
            : type === "transparent"
              ? "transparent"
              : c1);
      payload = {
        id: editingRow?.id,
        name: formState.name,
        category: formState.category,
        type,
        color1: c1,
        color2: c2 || null,
        color3: String(formState.color3 || "") || null,
        angle,
        css_value: autoCss,
        grain: Boolean(formState.grain),
        is_dark_surface: Boolean(formState.is_dark_surface),
        recommended_fg: String(formState.recommended_fg || "#0F1412"),
        sort_order: Number(formState.sort_order) || 0,
        is_active: Boolean(formState.is_active),
      };
    } else if (resource === "dynamic-links") {
      payload = {
        id: editingRow?.id,
        title: formState.title,
        slug: String(formState.slug || "")
          .toLowerCase()
          .replace(/[^a-z0-9-_]/g, ""),
        target_url: formState.target_url,
        is_active: Boolean(formState.is_active),
        expires_at: formState.expires_at ? String(formState.expires_at) : null,
      };
    } else if (resource === "announcements") {
      payload = {
        ...formState,
        id: editingRow?.id,
        starts_at: formState.starts_at ? String(formState.starts_at) : null,
        ends_at: formState.ends_at ? String(formState.ends_at) : null,
      };
    }

    const method = editingRow ? "PATCH" : "POST";
    const res = await fetch(`/api/admin/${resource}`, {
      method,
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });

    if (res.ok) {
      toast(editingRow ? "Muvaffaqiyatli yangilandi!" : "Muvaffaqiyatli yaratildi!", "success");
      setModalOpen(false);
      loadRows();
    } else {
      const err = await res.json();
      toast(err.error || "Saqlashda xatolik", "error");
    }
  };

  const handleToggleActive = async (row: Record<string, unknown>) => {
    const res = await fetch(`/api/admin/${resource}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: row.id, is_active: !row.is_active }),
    });
    if (res.ok) {
      toast("Holat yangilandi", "success");
      loadRows();
    }
  };

  const handleDuplicate = async (id: string) => {
    const res = await fetch(`/api/admin/${resource}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ _action: "duplicate", id }),
    });
    if (res.ok) {
      toast("Nusxa yaratildi!", "success");
      loadRows();
    }
  };

  const handleDelete = async (ids: string[]) => {
    const ok = await confirm({
      message: `${ids.length} ta yozuvni o'chirmoqchimisiz?`,
      danger: true,
    });
    if (!ok) return;

    const res = await fetch(`/api/admin/${resource}`, {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ids }),
    });
    if (res.ok) {
      toast("O'chirildi!", "success");
      loadRows();
    }
  };

  const handleClearAuditLogs = async () => {
    const ok = await confirm({
      message: "Barcha audit loglarni tozalamoqchimisiz?",
      danger: true,
    });
    if (!ok) return;
    const res = await fetch("/api/admin/audit-logs", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clearAll: true }),
    });
    if (res.ok) {
      toast("Audit loglar tozalandi", "success");
      loadRows();
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-2 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none";

  return (
    <div className="space-y-4">
      {/* Header Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-extrabold text-[var(--text)]">{title}</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Jami: {filtered.length} ta yozuv
            {offline ? " (Supabase service_role ulanmagan)" : ""}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => exportTableData(filtered, `qrcraft-${resource}`, "csv")}
            className="studio-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-bold text-[var(--text)]"
          >
            <Download className="h-3.5 w-3.5" />
            CSV
          </button>
          <button
            type="button"
            onClick={() => exportTableData(filtered, `qrcraft-${resource}`, "json")}
            className="studio-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs font-bold text-[var(--text)]"
          >
            <Download className="h-3.5 w-3.5" />
            JSON
          </button>
          {resource === "audit-logs" ? (
            <button
              type="button"
              onClick={handleClearAuditLogs}
              className="studio-btn inline-flex items-center gap-1.5 rounded-xl bg-[var(--danger)] px-3.5 py-2 text-xs font-bold text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Loglarni tozalash
            </button>
          ) : resource !== "feedback" ? (
            <button
              type="button"
              onClick={openCreateModal}
              className="studio-btn inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white hover:bg-[var(--accent-hover)]"
            >
              <Plus className="h-4 w-4" />
              Yangi qo&apos;shish
            </button>
          ) : null}
        </div>
      </div>

      {/* Filters & Bulk Actions */}
      <div className="studio-card flex flex-wrap items-center justify-between gap-2.5 rounded-2xl p-3">
        <div className="flex flex-1 flex-wrap items-center gap-2 min-w-[200px]">
          <div className="relative flex-1 min-w-[180px] max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[var(--text-muted)]" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Qidirish..."
              className="w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] pl-8 pr-3 py-1.5 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:outline-none"
            />
          </div>

          {resource !== "audit-logs" && (
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)]"
            >
              <option value="all">Barcha holatlar</option>
              {resource === "feedback" ? (
                <>
                  <option value="new">Yangi</option>
                  <option value="read">O&apos;qildi</option>
                  <option value="resolved">Hal qilindi</option>
                </>
              ) : (
                <>
                  <option value="active">Faol</option>
                  <option value="inactive">Nofaol</option>
                </>
              )}
            </select>
          )}

          {(resource === "templates" || resource === "backgrounds") && (
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--text)]"
            >
              <option value="all">Barcha kategoriyalar</option>
              {resource === "templates" ? (
                <>
                  <option value="business">Business</option>
                  <option value="cafe">Cafe</option>
                  <option value="wifi">Wi-Fi</option>
                  <option value="telegram">Telegram</option>
                  <option value="social">Social</option>
                  <option value="minimal">Minimal</option>
                </>
              ) : (
                <>
                  <option value="minimal">Minimal</option>
                  <option value="gradient">Gradient</option>
                  <option value="dark">Dark</option>
                  <option value="warm">Warm</option>
                  <option value="cool">Cool</option>
                  <option value="texture">Texture</option>
                </>
              )}
            </select>
          )}

          <button
            type="button"
            onClick={() => setSortAsc((s) => !s)}
            className="studio-btn inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-2.5 py-1.5 text-xs font-semibold text-[var(--text)]"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
            Saralash
          </button>
        </div>

        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={() => handleDelete(selectedIds)}
            className="studio-btn inline-flex items-center gap-1.5 rounded-xl bg-[var(--danger)] px-3 py-1.5 text-xs font-bold text-white"
          >
            <Trash2 className="h-3.5 w-3.5" />
            Tanlanganlarni o&apos;chirish ({selectedIds.length})
          </button>
        )}
      </div>

      {/* Table */}
      <div className="studio-card overflow-hidden rounded-2xl">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[var(--border)] bg-[var(--surface-2)]/70 text-[11px] font-bold uppercase text-[var(--text-muted)]">
              <tr>
                <th className="p-3 w-8">
                  <input
                    type="checkbox"
                    checked={
                      paginated.length > 0 &&
                      paginated.every((r) => selectedIds.includes(String(r.id)))
                    }
                    onChange={(e) => {
                      if (e.target.checked) {
                        setSelectedIds(paginated.map((r) => String(r.id)));
                      } else {
                        setSelectedIds([]);
                      }
                    }}
                    className="accent-[var(--accent)]"
                  />
                </th>
                <th className="p-3">Asosiy ma&apos;lumot</th>
                <th className="p-3">Tafsilot</th>
                <th className="p-3">Holat</th>
                <th className="p-3 text-right">Amallar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {loading ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[var(--text-muted)]">
                    Yuklanmoqda...
                  </td>
                </tr>
              ) : paginated.length === 0 ? (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-[var(--text-muted)]">
                    Yozuvlar topilmadi.
                  </td>
                </tr>
              ) : (
                paginated.map((row) => {
                  const id = String(row.id);
                  const checked = selectedIds.includes(id);
                  return (
                    <tr
                      key={id}
                      className="hover:bg-[var(--surface-2)]/40 transition-colors"
                    >
                      <td className="p-3">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={(e) =>
                            setSelectedIds((prev) =>
                              e.target.checked
                                ? [...prev, id]
                                : prev.filter((x) => x !== id)
                            )
                          }
                          className="accent-[var(--accent)]"
                        />
                      </td>
                      <td className="p-3">
                        <div className="flex items-center gap-3">
                          {resource === "templates" && (
                            <span
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[var(--border)]"
                              style={{
                                background: String(
                                  ((row.config as Record<string, unknown>)?.cardBgColor as string) ||
                                    "#FFFFFF"
                                ),
                                color: String(
                                  ((row.config as Record<string, unknown>)?.fgColor as string) ||
                                    "#0F1412"
                                ),
                              }}
                            >
                              <QrCode className="h-5 w-5" />
                            </span>
                          )}
                          {resource === "backgrounds" && (
                            <span
                              className="h-9 w-9 shrink-0 rounded-xl border border-[var(--border)]"
                              style={{ background: String(row.css_value || "#FFFFFF") }}
                            />
                          )}
                          <div className="min-w-0">
                            <p className="font-bold text-[var(--text)] truncate max-w-[260px]">
                              {String(
                                row.name ??
                                  row.title ??
                                  row.title_uz ??
                                  row.question_uz ??
                                  row.subject ??
                                  row.action ??
                                  id
                              )}
                            </p>
                            <p className="font-mono-code text-[11px] text-[var(--text-muted)] truncate max-w-[280px]">
                              {String(
                                row.slug
                                  ? `/r/${row.slug} → ${row.target_url}`
                                  : row.description ??
                                      row.css_value ??
                                      row.message_uz ??
                                      row.contact ??
                                      row.entity_type ??
                                      ""
                              )}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-3 font-mono-code text-[11px] text-[var(--text-muted)]">
                        {resource === "dynamic-links"
                          ? `Skaner: ${row.scan_count ?? 0}`
                          : resource === "audit-logs"
                            ? `${row.ip_address ?? "-"} • ${new Date(
                                String(row.created_at)
                              ).toLocaleString()}`
                            : String(
                                row.category ?? row.type ?? row.sort_order ?? ""
                              )}
                      </td>
                      <td className="p-3">
                        {resource === "feedback" ? (
                          <span className="rounded-lg bg-[var(--accent-soft)] px-2 py-1 text-[11px] font-bold text-[var(--accent)]">
                            {String(row.status)}
                          </span>
                        ) : resource === "audit-logs" ? (
                          <span className="rounded-lg bg-[var(--surface-2)] px-2 py-1 text-[11px] font-bold">
                            {String(row.action)}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleToggleActive(row)}
                            className={`studio-btn rounded-lg px-2.5 py-1 text-[11px] font-bold ${
                              row.is_active
                                ? "bg-[var(--success)]/15 text-[var(--success)]"
                                : "bg-[var(--surface-2)] text-[var(--text-muted)]"
                            }`}
                          >
                            {row.is_active ? "Faol" : "Nofaol"}
                          </button>
                        )}
                      </td>
                      <td className="p-3">
                        <div className="flex items-center justify-end gap-1.5">
                          {resource === "templates" && (
                            <button
                              type="button"
                              onClick={() => handleDuplicate(id)}
                              title="Nusxalash"
                              className="studio-btn rounded-lg border border-[var(--border)] p-1.5 text-[var(--text-muted)] hover:text-[var(--accent)]"
                            >
                              <Copy className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {resource !== "audit-logs" && (
                            <button
                              type="button"
                              onClick={() => openEditModal(row)}
                              title="Tahrirlash"
                              className="studio-btn rounded-lg border border-[var(--border)] p-1.5 text-[var(--text-muted)] hover:text-[var(--accent)]"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleDelete([id])}
                            title="O'chirish"
                            className="studio-btn rounded-lg border border-[var(--border)] p-1.5 text-[var(--text-muted)] hover:text-[var(--danger)]"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        <div className="flex items-center justify-between border-t border-[var(--border)] px-4 py-3 text-xs text-[var(--text-muted)]">
          <span>
            Sahifa {page} / {totalPages}
          </span>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="studio-btn rounded-lg border border-[var(--border)] p-1.5 disabled:opacity-40"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              className="studio-btn rounded-lg border border-[var(--border)] p-1.5 disabled:opacity-40"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </div>

      {/* Create / Edit Modal */}
      {modalOpen && (
        <div
          className="fixed inset-0 z-[95] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setModalOpen(false)}
        >
          <div
            className="max-h-[88vh] w-full max-w-xl overflow-y-auto rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-extrabold text-[var(--text)]">
                {editingRow ? "Tahrirlash" : "Yangi qo'shish"} — {title}
              </h3>
              <button
                type="button"
                onClick={() => setModalOpen(false)}
                className="rounded-lg p-1 text-[var(--text-muted)] hover:bg-[var(--surface-2)]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleSaveModal} className="space-y-3.5">
              {resource === "templates" && (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Nomi</label>
                      <input
                        required
                        value={String(formState.name ?? "")}
                        onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Kategoriya</label>
                      <select
                        value={String(formState.category ?? "business")}
                        onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                        className={inputClass}
                      >
                        <option value="business">Business</option>
                        <option value="cafe">Cafe</option>
                        <option value="wifi">Wi-Fi</option>
                        <option value="telegram">Telegram</option>
                        <option value="social">Social</option>
                        <option value="minimal">Minimal</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Tavsif</label>
                    <input
                      value={String(formState.description ?? "")}
                      onChange={(e) => setFormState({ ...formState, description: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">QR rangi</label>
                      <input
                        type="color"
                        value={String(formState.fgColor ?? "#0F1412")}
                        onChange={(e) => setFormState({ ...formState, fgColor: e.target.value })}
                        className="h-9 w-full rounded-lg cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Fon rangi</label>
                      <input
                        type="color"
                        value={String(formState.cardBgColor ?? "#FFFFFF")}
                        onChange={(e) => setFormState({ ...formState, cardBgColor: e.target.value })}
                        className="h-9 w-full rounded-lg cursor-pointer"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Ramka rangi</label>
                      <input
                        type="color"
                        value={String(formState.frameColor ?? "#0D9488")}
                        onChange={(e) => setFormState({ ...formState, frameColor: e.target.value })}
                        className="h-9 w-full rounded-lg cursor-pointer"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Ramka matni</label>
                      <input
                        value={String(formState.frameText ?? "")}
                        onChange={(e) => setFormState({ ...formState, frameText: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Tartib raqami</label>
                      <input
                        type="number"
                        value={Number(formState.sort_order ?? 1)}
                        onChange={(e) =>
                          setFormState({ ...formState, sort_order: Number(e.target.value) })
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-4 pt-1">
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formState.is_featured)}
                        onChange={(e) =>
                          setFormState({ ...formState, is_featured: e.target.checked })
                        }
                      />
                      Tavsiya etilgan
                    </label>
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={Boolean(formState.is_active)}
                        onChange={(e) =>
                          setFormState({ ...formState, is_active: e.target.checked })
                        }
                      />
                      Faol
                    </label>
                  </div>
                </>
              )}

              {resource === "backgrounds" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Nomi</label>
                      <input
                        required
                        value={String(formState.name ?? "")}
                        onChange={(e) => setFormState({ ...formState, name: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Turi</label>
                      <select
                        value={String(formState.type ?? "linear")}
                        onChange={(e) => setFormState({ ...formState, type: e.target.value })}
                        className={inputClass}
                      >
                        <option value="solid">Solid</option>
                        <option value="linear">Linear</option>
                        <option value="radial">Radial</option>
                        <option value="transparent">Transparent</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Rang 1</label>
                      <input
                        value={String(formState.color1 ?? "#FFFFFF")}
                        onChange={(e) => setFormState({ ...formState, color1: e.target.value })}
                        className={`${inputClass} font-mono-code`}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Rang 2</label>
                      <input
                        value={String(formState.color2 ?? "")}
                        onChange={(e) => setFormState({ ...formState, color2: e.target.value })}
                        className={`${inputClass} font-mono-code`}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Burchak</label>
                      <input
                        type="number"
                        value={Number(formState.angle ?? 135)}
                        onChange={(e) => setFormState({ ...formState, angle: Number(e.target.value) })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">CSS qiymati</label>
                    <input
                      value={String(formState.css_value ?? "")}
                      onChange={(e) => setFormState({ ...formState, css_value: e.target.value })}
                      className={`${inputClass} font-mono-code`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Kategoriya</label>
                      <select
                        value={String(formState.category ?? "gradient")}
                        onChange={(e) => setFormState({ ...formState, category: e.target.value })}
                        className={inputClass}
                      >
                        <option value="minimal">Minimal</option>
                        <option value="gradient">Gradient</option>
                        <option value="dark">Dark</option>
                        <option value="warm">Warm</option>
                        <option value="cool">Cool</option>
                        <option value="texture">Texture</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Tavsiya QR rangi</label>
                      <input
                        value={String(formState.recommended_fg ?? "#0F1412")}
                        onChange={(e) =>
                          setFormState({ ...formState, recommended_fg: e.target.value })
                        }
                        className={`${inputClass} font-mono-code`}
                      />
                    </div>
                  </div>
                </>
              )}

              {resource === "dynamic-links" && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Nomi</label>
                      <input
                        required
                        value={String(formState.title ?? "")}
                        onChange={(e) => setFormState({ ...formState, title: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Slug (/r/...)</label>
                      <input
                        required
                        value={String(formState.slug ?? "")}
                        onChange={(e) => setFormState({ ...formState, slug: e.target.value })}
                        className={`${inputClass} font-mono-code`}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Manzil URL</label>
                    <input
                      type="url"
                      required
                      value={String(formState.target_url ?? "")}
                      onChange={(e) => setFormState({ ...formState, target_url: e.target.value })}
                      className={`${inputClass} font-mono-code`}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      Muddat (expires_at — ixtiyoriy)
                    </label>
                    <input
                      type="datetime-local"
                      value={
                        formState.expires_at
                          ? String(formState.expires_at).slice(0, 16)
                          : ""
                      }
                      onChange={(e) =>
                        setFormState({ ...formState, expires_at: e.target.value })
                      }
                      className={inputClass}
                    />
                  </div>
                </>
              )}

              {resource === "announcements" && (
                <>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Sarlavha UZ</label>
                      <input
                        required
                        value={String(formState.title_uz ?? "")}
                        onChange={(e) => setFormState({ ...formState, title_uz: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Sarlavha RU</label>
                      <input
                        required
                        value={String(formState.title_ru ?? "")}
                        onChange={(e) => setFormState({ ...formState, title_ru: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Title EN</label>
                      <input
                        required
                        value={String(formState.title_en ?? "")}
                        onChange={(e) => setFormState({ ...formState, title_en: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <textarea
                      rows={2}
                      placeholder="Matn UZ"
                      value={String(formState.message_uz ?? "")}
                      onChange={(e) => setFormState({ ...formState, message_uz: e.target.value })}
                      className={inputClass}
                    />
                    <textarea
                      rows={2}
                      placeholder="Текст RU"
                      value={String(formState.message_ru ?? "")}
                      onChange={(e) => setFormState({ ...formState, message_ru: e.target.value })}
                      className={inputClass}
                    />
                    <textarea
                      rows={2}
                      placeholder="Message EN"
                      value={String(formState.message_en ?? "")}
                      onChange={(e) => setFormState({ ...formState, message_en: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="mb-1 block text-xs font-semibold">Turi</label>
                      <select
                        value={String(formState.type ?? "info")}
                        onChange={(e) => setFormState({ ...formState, type: e.target.value })}
                        className={inputClass}
                      >
                        <option value="info">Info</option>
                        <option value="promo">Promo</option>
                        <option value="warning">Warning</option>
                      </select>
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold">CTA Havola</label>
                      <input
                        value={String(formState.cta_url ?? "")}
                        onChange={(e) => setFormState({ ...formState, cta_url: e.target.value })}
                        className={inputClass}
                      />
                    </div>
                  </div>
                </>
              )}

              {resource === "faqs" && (
                <>
                  <input
                    required
                    placeholder="Savol (UZ)"
                    value={String(formState.question_uz ?? "")}
                    onChange={(e) => setFormState({ ...formState, question_uz: e.target.value })}
                    className={inputClass}
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Javob (UZ)"
                    value={String(formState.answer_uz ?? "")}
                    onChange={(e) => setFormState({ ...formState, answer_uz: e.target.value })}
                    className={inputClass}
                  />
                  <input
                    required
                    placeholder="Вопрос (RU)"
                    value={String(formState.question_ru ?? "")}
                    onChange={(e) => setFormState({ ...formState, question_ru: e.target.value })}
                    className={inputClass}
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Ответ (RU)"
                    value={String(formState.answer_ru ?? "")}
                    onChange={(e) => setFormState({ ...formState, answer_ru: e.target.value })}
                    className={inputClass}
                  />
                  <input
                    required
                    placeholder="Question (EN)"
                    value={String(formState.question_en ?? "")}
                    onChange={(e) => setFormState({ ...formState, question_en: e.target.value })}
                    className={inputClass}
                  />
                  <textarea
                    rows={2}
                    required
                    placeholder="Answer (EN)"
                    value={String(formState.answer_en ?? "")}
                    onChange={(e) => setFormState({ ...formState, answer_en: e.target.value })}
                    className={inputClass}
                  />
                </>
              )}

              {resource === "feedback" && (
                <>
                  <div className="rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/50 p-3 text-xs space-y-1">
                    <p className="font-bold">{String(formState.name ?? "")} ({String(formState.contact ?? "")})</p>
                    <p className="text-[var(--text-muted)]">{String(formState.message ?? "")}</p>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Holat</label>
                    <select
                      value={String(formState.status ?? "new")}
                      onChange={(e) => setFormState({ ...formState, status: e.target.value })}
                      className={inputClass}
                    >
                      <option value="new">Yangi</option>
                      <option value="read">O&apos;qildi</option>
                      <option value="resolved">Hal qilindi</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">Admin ichki eslatmasi</label>
                    <textarea
                      rows={3}
                      value={String(formState.admin_note ?? "")}
                      onChange={(e) => setFormState({ ...formState, admin_note: e.target.value })}
                      className={inputClass}
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end gap-2 pt-3 border-t border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="studio-btn rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-4 py-2 text-xs font-bold"
                >
                  Bekor qilish
                </button>
                <button
                  type="submit"
                  className="studio-btn inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-5 py-2 text-xs font-bold text-white"
                >
                  <Check className="h-3.5 w-3.5" />
                  Saqlash
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminSettingsAndLogsSection() {
  const { toast } = useApp();
  const [settings, setSettings] = useState<SiteSettingsRecord>(DEFAULT_SITE_SETTINGS);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/admin/settings")
      .then((r) => r.json())
      .then((json) => {
        if (json.data && json.data[0]) {
          setSettings({ ...DEFAULT_SITE_SETTINGS, ...json.data[0] });
        }
      })
      .catch(() => {});
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        toast("Sayt sozlamalari saqlandi!", "success");
      } else {
        toast("Saqlashda xatolik", "error");
      }
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2 text-xs text-[var(--text)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none";

  return (
    <div className="space-y-8">
      <form onSubmit={handleSave} className="studio-card rounded-2xl p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-extrabold text-[var(--text)]">Sayt sozlamalari</h2>
            <p className="text-xs text-[var(--text-muted)]">
              Platformaning umumiy konfiguratsiyasi va xavfsizlik cheklovlari
            </p>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="studio-btn inline-flex items-center gap-1.5 rounded-xl bg-[var(--accent)] px-4 py-2 text-xs font-bold text-white"
          >
            <Save className="h-3.5 w-3.5" />
            {saving ? "..." : "Saqlash"}
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="mb-1 block text-xs font-semibold">Sayt nomi</label>
            <input
              value={settings.site_name}
              onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Asosiy til</label>
            <select
              value={settings.default_locale}
              onChange={(e) =>
                setSettings({ ...settings, default_locale: e.target.value as "uz" | "ru" | "en" })
              }
              className={inputClass}
            >
              <option value="uz">O&apos;zbek (UZ)</option>
              <option value="ru">Русский (RU)</option>
              <option value="en">English (EN)</option>
            </select>
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Maksimal logo hajmi (MB)</label>
            <input
              type="number"
              min={1}
              max={20}
              value={settings.max_logo_size_mb}
              onChange={(e) =>
                setSettings({ ...settings, max_logo_size_mb: Number(e.target.value) })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Footer muallif</label>
            <input
              value={settings.footer_author}
              onChange={(e) => setSettings({ ...settings, footer_author: e.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Telegram handle</label>
            <input
              value={settings.footer_telegram_handle}
              onChange={(e) =>
                setSettings({ ...settings, footer_telegram_handle: e.target.value })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-semibold">Telegram URL</label>
            <input
              value={settings.footer_telegram_url}
              onChange={(e) =>
                setSettings({ ...settings, footer_telegram_url: e.target.value })
              }
              className={inputClass}
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-2">
          <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
            <input
              type="checkbox"
              checked={settings.allow_public_dynamic_qr}
              onChange={(e) =>
                setSettings({ ...settings, allow_public_dynamic_qr: e.target.checked })
              }
              className="accent-[var(--accent)]"
            />
            Ommaviy dinamik QR yaratishga ruxsat
          </label>
          <label className="flex items-center gap-2 text-xs font-semibold text-[var(--danger)] cursor-pointer">
            <input
              type="checkbox"
              checked={settings.maintenance_mode}
              onChange={(e) =>
                setSettings({ ...settings, maintenance_mode: e.target.checked })
              }
              className="accent-[var(--danger)]"
            />
            <ShieldAlert className="h-3.5 w-3.5" />
            Texnik ishlar (Maintenance) rejimi
          </label>
        </div>
      </form>

      <AdminCrudTable resource="audit-logs" title="Xavfsizlik va Audit loglari" />
    </div>
  );
}
