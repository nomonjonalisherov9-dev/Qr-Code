"use client";

import React, { useRef, useState } from "react";
import {
  Calendar,
  Frame,
  Globe,
  Image as ImageIcon,
  Instagram,
  Mail,
  MapPin,
  MessageCircle,
  MessageSquare,
  Palette,
  Phone,
  Send,
  Shapes,
  Trash2,
  Type,
  Upload,
  UserSquare2,
  Wifi,
  FileText,
} from "lucide-react";
import type {
  CornerDotStyle,
  CornerSquareStyle,
  DotStyle,
  ErrorCorrectionLevel,
  FrameStyle,
  QRConfig,
  QRContentData,
  QRContentType,
} from "@/types/qr";
import { BUILTIN_LOGO_PRESETS, COLOR_PALETTES } from "@/lib/fallback-data";
import { StudioSlider } from "@/components/ui/StudioSlider";
import { useApp } from "@/components/providers/AppContext";

type EditorTab = "content" | "colorBg" | "shape" | "logo" | "frame";

interface QREditorPanelProps {
  config: QRConfig;
  onChangeConfig: (next: QRConfig, pushHistory?: boolean) => void;
  uploadedLogoUrl: string | null;
  onChangeUploadedLogo: (dataUrl: string | null) => void;
  customBgImageUrl: string | null;
  onChangeCustomBgImage: (dataUrl: string | null) => void;
  maxLogoSizeMb?: number;
}

const CONTENT_TYPES: Array<{
  id: QRContentType;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: "url", icon: Globe },
  { id: "text", icon: Type },
  { id: "wifi", icon: Wifi },
  { id: "vcard", icon: UserSquare2 },
  { id: "telegram", icon: Send },
  { id: "instagram", icon: Instagram },
  { id: "whatsapp", icon: MessageCircle },
  { id: "phone", icon: Phone },
  { id: "email", icon: Mail },
  { id: "sms", icon: MessageSquare },
  { id: "geo", icon: MapPin },
  { id: "event", icon: Calendar },
];

const DOT_STYLES: DotStyle[] = [
  "square",
  "rounded",
  "dots",
  "classy",
  "classy-rounded",
  "extra-rounded",
];

const CORNER_SQUARE_STYLES: CornerSquareStyle[] = [
  "square",
  "dot",
  "extra-rounded",
];

const CORNER_DOT_STYLES: CornerDotStyle[] = ["square", "dot"];
const EC_LEVELS: Array<{ id: ErrorCorrectionLevel; pct: string }> = [
  { id: "L", pct: "7%" },
  { id: "M", pct: "15%" },
  { id: "Q", pct: "25%" },
  { id: "H", pct: "30%" },
];

const FRAME_STYLES: FrameStyle[] = [
  "none",
  "bottom-banner",
  "top-banner",
  "rounded-card",
  "phone",
  "badge",
  "corner-brackets",
  "minimal-border",
];

export function QREditorPanel({
  config,
  onChangeConfig,
  uploadedLogoUrl,
  onChangeUploadedLogo,
  customBgImageUrl,
  onChangeCustomBgImage,
  maxLogoSizeMb = 5,
}: QREditorPanelProps) {
  const { t, toast } = useApp();
  const [activeTab, setActiveTab] = useState<EditorTab>("content");
  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const bgInputRef = useRef<HTMLInputElement | null>(null);

  const updateData = <K extends keyof QRContentData>(key: K, value: QRContentData[K]) => {
    onChangeConfig(
      {
        ...config,
        contentData: {
          ...config.contentData,
          [key]: value,
        },
      },
      false
    );
  };

  const handleImageFile = (
    file: File | undefined,
    onLoaded: (dataUrl: string) => void
  ) => {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      toast("Faqat rasm fayllari (PNG, SVG, JPG, WebP) qo'llab-quvvatlanadi.", "error");
      return;
    }
    if (file.size > maxLogoSizeMb * 1024 * 1024) {
      toast(`Fayl hajmi ${maxLogoSizeMb} MB dan oshmasligi kerak.`, "warning");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        onLoaded(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const tabs: Array<{
    id: EditorTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    { id: "content", label: t.tabs.content, icon: FileText },
    { id: "colorBg", label: t.tabs.colorBg, icon: Palette },
    { id: "shape", label: t.tabs.shape, icon: Shapes },
    { id: "logo", label: t.tabs.logo, icon: ImageIcon },
    { id: "frame", label: t.tabs.frame, icon: Frame },
  ];

  const inputClass =
    "w-full rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3.5 py-2.5 text-sm text-[var(--text)] placeholder:text-[var(--text-muted)] focus:border-[var(--accent)] focus:bg-[var(--surface)] focus:outline-none transition-colors";

  return (
    <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] shadow-sm overflow-hidden">
      {/* Sticky Tab Navigation */}
      <div className="no-scrollbar flex overflow-x-auto border-b border-[var(--border)] bg-[var(--surface-2)]/60 p-1.5 gap-1">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`studio-btn flex flex-1 min-w-fit items-center justify-center gap-1.5 rounded-xl px-3 py-2.5 text-xs font-bold whitespace-nowrap ${
                active
                  ? "bg-[var(--surface)] text-[var(--accent)] shadow-sm border border-[var(--border)]"
                  : "text-[var(--text-muted)] hover:text-[var(--text)] border border-transparent"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Body */}
      <div className="p-4 sm:p-6 space-y-6">
        {/* ================= TAB 1: CONTENT ================= */}
        {activeTab === "content" && (
          <div className="space-y-5">
            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {CONTENT_TYPES.map((ct) => {
                const Icon = ct.icon;
                const active = config.contentType === ct.id;
                return (
                  <button
                    key={ct.id}
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...config, contentType: ct.id }, true)
                    }
                    className={`studio-btn flex flex-col items-center justify-center gap-1.5 rounded-xl border p-2.5 text-center ${
                      active
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--surface)] text-[var(--text-muted)] hover:border-[var(--text-muted)] hover:text-[var(--text)]"
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                    <span className="text-[11px] font-semibold leading-tight">
                      {t.contentTypes[ct.id]}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)]/50 p-4 space-y-3.5">
              {config.contentType === "url" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--text)]">
                    {t.fields.url}
                  </label>
                  <input
                    type="url"
                    value={config.contentData.url}
                    onChange={(e) => updateData("url", e.target.value)}
                    placeholder={t.fields.urlPlaceholder}
                    className={`${inputClass} font-mono-code`}
                  />
                </div>
              )}

              {config.contentType === "text" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--text)]">
                    {t.fields.text}
                  </label>
                  <textarea
                    rows={4}
                    value={config.contentData.text}
                    onChange={(e) => updateData("text", e.target.value)}
                    placeholder={t.fields.textPlaceholder}
                    className={inputClass}
                  />
                </div>
              )}

              {config.contentType === "wifi" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1.5 block text-xs font-semibold">
                      {t.fields.wifiSsid}
                    </label>
                    <input
                      type="text"
                      value={config.contentData.wifiSsid}
                      onChange={(e) => updateData("wifiSsid", e.target.value)}
                      placeholder="Office_5G"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      {t.fields.wifiEncryption}
                    </label>
                    <select
                      value={config.contentData.wifiEncryption}
                      onChange={(e) =>
                        updateData(
                          "wifiEncryption",
                          e.target.value as "WPA" | "WEP" | "nopass"
                        )
                      }
                      className={inputClass}
                    >
                      <option value="WPA">WPA / WPA2 / WPA3</option>
                      <option value="WEP">WEP</option>
                      <option value="nopass">{t.fields.wifiOpen}</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold">
                      {t.fields.wifiPassword}
                    </label>
                    <input
                      type="text"
                      disabled={config.contentData.wifiEncryption === "nopass"}
                      value={config.contentData.wifiPassword}
                      onChange={(e) => updateData("wifiPassword", e.target.value)}
                      placeholder="••••••••"
                      className={`${inputClass} disabled:opacity-50`}
                    />
                  </div>
                  <label className="sm:col-span-2 flex items-center gap-2.5 cursor-pointer select-none pt-1">
                    <input
                      type="checkbox"
                      checked={config.contentData.wifiHidden}
                      onChange={(e) => updateData("wifiHidden", e.target.checked)}
                      className="h-4 w-4 accent-[var(--accent)] rounded"
                    />
                    <span className="text-xs font-semibold text-[var(--text)]">
                      {t.fields.wifiHidden}
                    </span>
                  </label>
                </div>
              )}

              {config.contentType === "vcard" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.firstName}</label>
                    <input
                      type="text"
                      value={config.contentData.vcardFirstName}
                      onChange={(e) => updateData("vcardFirstName", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.lastName}</label>
                    <input
                      type="text"
                      value={config.contentData.vcardLastName}
                      onChange={(e) => updateData("vcardLastName", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.phone}</label>
                    <input
                      type="tel"
                      value={config.contentData.vcardPhone}
                      onChange={(e) => updateData("vcardPhone", e.target.value)}
                      placeholder="+998 90 123 45 67"
                      className={`${inputClass} font-mono-code`}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.email}</label>
                    <input
                      type="email"
                      value={config.contentData.vcardEmail}
                      onChange={(e) => updateData("vcardEmail", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.org}</label>
                    <input
                      type="text"
                      value={config.contentData.vcardOrg}
                      onChange={(e) => updateData("vcardOrg", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.title}</label>
                    <input
                      type="text"
                      value={config.contentData.vcardTitle}
                      onChange={(e) => updateData("vcardTitle", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.website}</label>
                    <input
                      type="url"
                      value={config.contentData.vcardWebsite}
                      onChange={(e) => updateData("vcardWebsite", e.target.value)}
                      className={`${inputClass} font-mono-code`}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.address}</label>
                    <input
                      type="text"
                      value={config.contentData.vcardAddress}
                      onChange={(e) => updateData("vcardAddress", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {config.contentType === "telegram" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    {t.fields.telegramUser}
                  </label>
                  <input
                    type="text"
                    value={config.contentData.telegramUsername}
                    onChange={(e) => updateData("telegramUsername", e.target.value)}
                    placeholder={t.fields.telegramPlaceholder}
                    className={`${inputClass} font-mono-code`}
                  />
                </div>
              )}

              {config.contentType === "instagram" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">
                    {t.fields.instagramUser}
                  </label>
                  <input
                    type="text"
                    value={config.contentData.instagramUsername}
                    onChange={(e) => updateData("instagramUsername", e.target.value)}
                    placeholder={t.fields.instagramPlaceholder}
                    className={`${inputClass} font-mono-code`}
                  />
                </div>
              )}

              {config.contentType === "whatsapp" && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      {t.fields.whatsappPhone}
                    </label>
                    <input
                      type="tel"
                      value={config.contentData.whatsappPhone}
                      onChange={(e) => updateData("whatsappPhone", e.target.value)}
                      placeholder="+998901234567"
                      className={`${inputClass} font-mono-code`}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">
                      {t.fields.whatsappMsg}
                    </label>
                    <textarea
                      rows={2}
                      value={config.contentData.whatsappMessage}
                      onChange={(e) => updateData("whatsappMessage", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {config.contentType === "phone" && (
                <div>
                  <label className="mb-1.5 block text-xs font-semibold">{t.fields.phone}</label>
                  <input
                    type="tel"
                    value={config.contentData.phoneNumber}
                    onChange={(e) => updateData("phoneNumber", e.target.value)}
                    placeholder="+998 90 123 45 67"
                    className={`${inputClass} font-mono-code`}
                  />
                </div>
              )}

              {config.contentType === "email" && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.emailTo}</label>
                    <input
                      type="email"
                      value={config.contentData.emailTo}
                      onChange={(e) => updateData("emailTo", e.target.value)}
                      placeholder="hello@company.uz"
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.emailSubject}</label>
                    <input
                      type="text"
                      value={config.contentData.emailSubject}
                      onChange={(e) => updateData("emailSubject", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.emailBody}</label>
                    <textarea
                      rows={3}
                      value={config.contentData.emailBody}
                      onChange={(e) => updateData("emailBody", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {config.contentType === "sms" && (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.smsPhone}</label>
                    <input
                      type="tel"
                      value={config.contentData.smsPhone}
                      onChange={(e) => updateData("smsPhone", e.target.value)}
                      placeholder="+998901234567"
                      className={`${inputClass} font-mono-code`}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.smsMsg}</label>
                    <textarea
                      rows={3}
                      value={config.contentData.smsMessage}
                      onChange={(e) => updateData("smsMessage", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {config.contentType === "geo" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.geoLat}</label>
                    <input
                      type="text"
                      value={config.contentData.geoLat}
                      onChange={(e) => updateData("geoLat", e.target.value)}
                      placeholder="41.2995"
                      className={`${inputClass} font-mono-code`}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.geoLng}</label>
                    <input
                      type="text"
                      value={config.contentData.geoLng}
                      onChange={(e) => updateData("geoLng", e.target.value)}
                      placeholder="69.2401"
                      className={`${inputClass} font-mono-code`}
                    />
                  </div>
                </div>
              )}

              {config.contentType === "event" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold">{t.fields.eventTitle}</label>
                    <input
                      type="text"
                      value={config.contentData.eventTitle}
                      onChange={(e) => updateData("eventTitle", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold">
                      {t.fields.eventLocation}
                    </label>
                    <input
                      type="text"
                      value={config.contentData.eventLocation}
                      onChange={(e) => updateData("eventLocation", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.eventStart}</label>
                    <input
                      type="datetime-local"
                      value={config.contentData.eventStart}
                      onChange={(e) => updateData("eventStart", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold">{t.fields.eventEnd}</label>
                    <input
                      type="datetime-local"
                      value={config.contentData.eventEnd}
                      onChange={(e) => updateData("eventEnd", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="mb-1 block text-xs font-semibold">{t.fields.eventDesc}</label>
                    <textarea
                      rows={2}
                      value={config.contentData.eventDescription}
                      onChange={(e) => updateData("eventDescription", e.target.value)}
                      className={inputClass}
                    />
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 2: COLOR & BACKGROUND ================= */}
        {activeTab === "colorBg" && (
          <div className="space-y-6">
            {/* Curated Palettes */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t.colorBg.palettes}
              </h4>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {COLOR_PALETTES.map((pal) => (
                  <button
                    key={pal.id}
                    type="button"
                    onClick={() =>
                      onChangeConfig(
                        {
                          ...config,
                          fgType: pal.fgType,
                          fgColor: pal.fgColor,
                          fgColor2: pal.fgColor2,
                          fgGradientAngle: pal.fgAngle,
                          useCustomCornerColors: true,
                          cornerSquareColor: pal.cornerSquareColor,
                          cornerDotColor: pal.cornerDotColor,
                          cardBgId: "custom",
                          cardBgType: pal.bgType,
                          cardBgColor: pal.bgColor,
                          cardBgColor2: pal.bgColor2 ?? pal.bgColor,
                          cardBgColor3: undefined,
                          cardBgAngle: pal.bgAngle ?? 135,
                        },
                        true
                      )
                    }
                    className="studio-btn flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface-2)]/70 p-2 text-left hover:border-[var(--accent)]"
                  >
                    <span
                      className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-black/10"
                      style={{ background: pal.bgColor }}
                    >
                      <span
                        className="h-3 w-3 rounded-sm"
                        style={{ background: pal.fgColor }}
                      />
                    </span>
                    <span className="truncate text-[11px] font-semibold text-[var(--text)]">
                      {pal.name}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Foreground Color */}
            <div className="space-y-3.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t.colorBg.fgTitle}
                </h4>
                <div className="flex rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5">
                  {(["solid", "linear", "radial"] as const).map((mode) => (
                    <button
                      key={mode}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, fgType: mode }, true)}
                      className={`studio-btn rounded-md px-2.5 py-1 text-[11px] font-bold ${
                        config.fgType === mode
                          ? "bg-[var(--accent)] text-white"
                          : "text-[var(--text-muted)] hover:text-[var(--text)]"
                      }`}
                    >
                      {t.colorBg[mode]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <ColorHexInput
                  label={t.colorBg.color1}
                  value={config.fgColor}
                  onChange={(v) => onChangeConfig({ ...config, fgColor: v }, false)}
                />
                {config.fgType !== "solid" && (
                  <ColorHexInput
                    label={t.colorBg.color2}
                    value={config.fgColor2}
                    onChange={(v) => onChangeConfig({ ...config, fgColor2: v }, false)}
                  />
                )}
              </div>

              {config.fgType === "linear" && (
                <StudioSlider
                  label={t.colorBg.angle}
                  value={config.fgGradientAngle}
                  min={0}
                  max={360}
                  unit="°"
                  onChange={(v) =>
                    onChangeConfig({ ...config, fgGradientAngle: v }, false)
                  }
                />
              )}

              {/* Custom Corner Eyes */}
              <div className="border-t border-[var(--border)] pt-3 space-y-3">
                <label className="flex items-center justify-between cursor-pointer">
                  <span className="text-xs font-semibold text-[var(--text)]">
                    {t.colorBg.customCorners}
                  </span>
                  <input
                    type="checkbox"
                    checked={config.useCustomCornerColors}
                    onChange={(e) =>
                      onChangeConfig(
                        { ...config, useCustomCornerColors: e.target.checked },
                        true
                      )
                    }
                    className="h-4 w-4 accent-[var(--accent)]"
                  />
                </label>

                {config.useCustomCornerColors && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <ColorHexInput
                      label={t.colorBg.outerCorner}
                      value={config.cornerSquareColor}
                      onChange={(v) =>
                        onChangeConfig({ ...config, cornerSquareColor: v }, false)
                      }
                    />
                    <ColorHexInput
                      label={t.colorBg.innerCorner}
                      value={config.cornerDotColor}
                      onChange={(v) =>
                        onChangeConfig({ ...config, cornerDotColor: v }, false)
                      }
                    />
                  </div>
                )}
              </div>
            </div>

            {/* Card Background Controls */}
            <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t.colorBg.cardBgTitle}
                </h4>
                <div className="flex flex-wrap rounded-lg border border-[var(--border)] bg-[var(--surface)] p-0.5 gap-0.5">
                  {(["solid", "linear", "radial", "transparent", "image"] as const).map(
                    (mode) => (
                      <button
                        key={mode}
                        type="button"
                        onClick={() =>
                          onChangeConfig(
                            { ...config, cardBgId: "custom", cardBgType: mode },
                            true
                          )
                        }
                        className={`studio-btn rounded-md px-2 py-1 text-[11px] font-bold ${
                          config.cardBgType === mode
                            ? "bg-[var(--accent)] text-white"
                            : "text-[var(--text-muted)] hover:text-[var(--text)]"
                        }`}
                      >
                        {t.colorBg[mode]}
                      </button>
                    )
                  )}
                </div>
              </div>

              {(config.cardBgType === "solid" ||
                config.cardBgType === "linear" ||
                config.cardBgType === "radial") && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ColorHexInput
                    label={t.colorBg.color1}
                    value={config.cardBgColor === "transparent" ? "#FFFFFF" : config.cardBgColor}
                    onChange={(v) =>
                      onChangeConfig(
                        { ...config, cardBgId: "custom", cardBgColor: v, cardBgColor3: undefined },
                        false
                      )
                    }
                  />
                  {config.cardBgType !== "solid" && (
                    <ColorHexInput
                      label={t.colorBg.color2}
                      value={config.cardBgColor2}
                      onChange={(v) =>
                        onChangeConfig(
                          { ...config, cardBgId: "custom", cardBgColor2: v, cardBgColor3: undefined },
                          false
                        )
                      }
                    />
                  )}
                </div>
              )}

              {config.cardBgType === "linear" && (
                <StudioSlider
                  label={t.colorBg.angle}
                  value={config.cardBgAngle}
                  min={0}
                  max={360}
                  unit="°"
                  onChange={(v) =>
                    onChangeConfig({ ...config, cardBgAngle: v }, false)
                  }
                />
              )}

              {config.cardBgType === "image" && (
                <div className="space-y-2.5">
                  <input
                    ref={bgInputRef}
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) =>
                      handleImageFile(e.target.files?.[0], (url) => {
                        onChangeCustomBgImage(url);
                        onChangeConfig({ ...config, cardBgType: "image" }, true);
                      })
                    }
                  />
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => bgInputRef.current?.click()}
                      className="studio-btn inline-flex items-center gap-2 rounded-xl border border-dashed border-[var(--accent)] bg-[var(--accent-soft)] px-4 py-2.5 text-xs font-bold text-[var(--accent)]"
                    >
                      <Upload className="h-4 w-4" />
                      {t.colorBg.uploadBg}
                    </button>
                    {customBgImageUrl && (
                      <button
                        type="button"
                        onClick={() => {
                          onChangeCustomBgImage(null);
                          onChangeConfig({ ...config, cardBgType: "solid" }, true);
                        }}
                        className="studio-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 text-xs font-semibold text-[var(--danger)]"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {t.colorBg.removeBg}
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Card Sliders */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-[var(--border)]">
                <StudioSlider
                  label={t.colorBg.bgOpacity}
                  value={config.cardBgOpacity}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) =>
                    onChangeConfig({ ...config, cardBgOpacity: v }, false)
                  }
                />
                <StudioSlider
                  label={t.colorBg.cardPadding}
                  value={config.cardPadding}
                  min={0}
                  max={80}
                  unit="px"
                  onChange={(v) =>
                    onChangeConfig({ ...config, cardPadding: v }, false)
                  }
                />
                <StudioSlider
                  label={t.colorBg.cardRadius}
                  value={config.cardRadius}
                  min={0}
                  max={48}
                  unit="px"
                  onChange={(v) =>
                    onChangeConfig({ ...config, cardRadius: v }, false)
                  }
                />
                <StudioSlider
                  label={t.colorBg.cardShadow}
                  value={config.cardShadow}
                  min={0}
                  max={100}
                  unit="%"
                  onChange={(v) =>
                    onChangeConfig({ ...config, cardShadow: v }, false)
                  }
                />
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: SHAPE & PRECISION ================= */}
        {activeTab === "shape" && (
          <div className="space-y-6">
            {/* Dot styles */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t.shape.dotStyle}
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {DOT_STYLES.map((ds) => {
                  const active = config.dotType === ds;
                  return (
                    <button
                      key={ds}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, dotType: ds }, true)}
                      className={`studio-btn rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border)] bg-[var(--surface-2)]/60 text-[var(--text)] hover:border-[var(--text-muted)]"
                      }`}
                    >
                      {t.shape.dots[ds]}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Corner Square & Dot */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t.shape.cornerSquare}
                </h4>
                <div className="grid grid-cols-3 gap-1.5">
                  {CORNER_SQUARE_STYLES.map((cs) => (
                    <button
                      key={cs}
                      type="button"
                      onClick={() =>
                        onChangeConfig({ ...config, cornerSquareType: cs }, true)
                      }
                      className={`studio-btn rounded-xl border px-2 py-2 text-[11px] font-semibold ${
                        config.cornerSquareType === cs
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border)] bg-[var(--surface-2)]/60 text-[var(--text)]"
                      }`}
                    >
                      {t.shape.corners[cs]}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                  {t.shape.cornerDot}
                </h4>
                <div className="grid grid-cols-2 gap-1.5">
                  {CORNER_DOT_STYLES.map((cd) => (
                    <button
                      key={cd}
                      type="button"
                      onClick={() =>
                        onChangeConfig({ ...config, cornerDotType: cd }, true)
                      }
                      className={`studio-btn rounded-xl border px-2 py-2 text-[11px] font-semibold ${
                        config.cornerDotType === cd
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border)] bg-[var(--surface-2)]/60 text-[var(--text)]"
                      }`}
                    >
                      {t.shape.corners[cd]}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Sliders */}
            <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/50 p-4">
              <StudioSlider
                label={t.shape.size}
                value={config.size}
                min={256}
                max={4096}
                step={64}
                unit="px"
                onChange={(v) => onChangeConfig({ ...config, size: v }, false)}
              />
              <StudioSlider
                label={t.shape.margin}
                value={config.margin}
                min={0}
                max={60}
                unit="px"
                onChange={(v) => onChangeConfig({ ...config, margin: v }, false)}
              />
            </div>

            {/* Error Correction */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t.shape.errorCorrection}
              </h4>
              <div className="grid grid-cols-4 gap-2">
                {EC_LEVELS.map((ec) => (
                  <button
                    key={ec.id}
                    type="button"
                    onClick={() =>
                      onChangeConfig({ ...config, errorCorrection: ec.id }, true)
                    }
                    className={`studio-btn flex flex-col items-center rounded-xl border py-2.5 ${
                      config.errorCorrection === ec.id
                        ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                        : "border-[var(--border)] bg-[var(--surface-2)]/60 text-[var(--text)]"
                    }`}
                  >
                    <span className="text-sm font-extrabold">{ec.id}</span>
                    <span className="font-mono-code text-[11px] opacity-75">{ec.pct}</span>
                  </button>
                ))}
              </div>
              <p className="text-[11px] text-[var(--text-muted)]">{t.shape.ecNote}</p>
            </div>
          </div>
        )}

        {/* ================= TAB 4: LOGO ================= */}
        {activeTab === "logo" && (
          <div className="space-y-5">
            {/* Drag & Drop Upload */}
            <input
              ref={logoInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={(e) =>
                handleImageFile(e.target.files?.[0], (url) => {
                  onChangeUploadedLogo(url);
                  onChangeConfig(
                    {
                      ...config,
                      logoPresetId: null,
                      errorCorrection: "H",
                    },
                    true
                  );
                  toast(t.logo.autoHNotice, "info");
                })
              }
            />

            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={(e) => {
                e.preventDefault();
                handleImageFile(e.dataTransfer.files?.[0], (url) => {
                  onChangeUploadedLogo(url);
                  onChangeConfig(
                    { ...config, logoPresetId: null, errorCorrection: "H" },
                    true
                  );
                  toast(t.logo.autoHNotice, "info");
                });
              }}
              onClick={() => logoInputRef.current?.click()}
              className="studio-btn flex flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-[var(--border)] bg-[var(--bg)]/60 p-6 text-center hover:border-[var(--accent)] hover:bg-[var(--accent-soft)]/40"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[var(--accent-soft)] text-[var(--accent)]">
                <Upload className="h-5 w-5" />
              </div>
              <p className="text-sm font-bold text-[var(--text)]">{t.logo.uploadTitle}</p>
              <p className="text-xs text-[var(--text-muted)]">{t.logo.uploadHint}</p>
            </div>

            {(uploadedLogoUrl || config.logoPresetId) && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onChangeUploadedLogo(null);
                    onChangeConfig({ ...config, logoPresetId: null }, true);
                  }}
                  className="studio-btn inline-flex items-center gap-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface-2)] px-3 py-1.5 text-xs font-semibold text-[var(--danger)] hover:border-[var(--danger)]"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  {t.logo.removeLogo}
                </button>
              </div>
            )}

            {/* Built-in SVG Icons */}
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t.logo.builtinIcons}
              </h4>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {BUILTIN_LOGO_PRESETS.map((preset) => {
                  const active = !uploadedLogoUrl && config.logoPresetId === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      onClick={() => {
                        onChangeUploadedLogo(null);
                        onChangeConfig(
                          {
                            ...config,
                            logoPresetId: active ? null : preset.id,
                            errorCorrection: active ? config.errorCorrection : "H",
                          },
                          true
                        );
                        if (!active) toast(t.logo.autoHNotice, "info");
                      }}
                      className={`studio-btn flex flex-col items-center gap-1.5 rounded-xl border p-2 ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-soft)]"
                          : "border-[var(--border)] bg-[var(--surface-2)]/50 hover:border-[var(--text-muted)]"
                      }`}
                    >
                      <img
                        src={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(preset.svg)}`}
                        alt={preset.label}
                        className="h-8 w-8 rounded-lg"
                      />
                      <span className="truncate max-w-full text-[10px] font-semibold text-[var(--text)]">
                        {preset.label}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Logo Sliders */}
            <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/50 p-4">
              <StudioSlider
                label={t.logo.logoSize}
                value={Math.round(config.logoSize * 100)}
                min={15}
                max={45}
                unit="%"
                onChange={(v) =>
                  onChangeConfig({ ...config, logoSize: Number((v / 100).toFixed(2)) }, false)
                }
              />
              <StudioSlider
                label={t.logo.logoMargin}
                value={config.logoMargin}
                min={0}
                max={20}
                unit="px"
                onChange={(v) => onChangeConfig({ ...config, logoMargin: v }, false)}
              />
              <StudioSlider
                label={t.logo.logoRadius}
                value={config.logoRadius}
                min={0}
                max={50}
                unit="%"
                onChange={(v) => onChangeConfig({ ...config, logoRadius: v }, false)}
              />
              <label className="flex items-center justify-between cursor-pointer pt-1">
                <span className="text-xs font-semibold text-[var(--text)]">
                  {t.logo.hideDots}
                </span>
                <input
                  type="checkbox"
                  checked={config.hideBackgroundDots}
                  onChange={(e) =>
                    onChangeConfig(
                      { ...config, hideBackgroundDots: e.target.checked },
                      true
                    )
                  }
                  className="h-4 w-4 accent-[var(--accent)]"
                />
              </label>
            </div>
          </div>
        )}

        {/* ================= TAB 5: FRAME ================= */}
        {activeTab === "frame" && (
          <div className="space-y-5">
            <div className="space-y-2.5">
              <h4 className="text-xs font-bold uppercase tracking-wider text-[var(--text-muted)]">
                {t.frame.styleTitle}
              </h4>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                {FRAME_STYLES.map((fs) => {
                  const active = config.frameStyle === fs;
                  return (
                    <button
                      key={fs}
                      type="button"
                      onClick={() => onChangeConfig({ ...config, frameStyle: fs }, true)}
                      className={`studio-btn rounded-xl border px-3 py-2.5 text-xs font-semibold ${
                        active
                          ? "border-[var(--accent)] bg-[var(--accent-soft)] text-[var(--accent)]"
                          : "border-[var(--border)] bg-[var(--surface-2)]/60 text-[var(--text)] hover:border-[var(--text-muted)]"
                      }`}
                    >
                      {t.frame.styles[fs]}
                    </button>
                  );
                })}
              </div>
            </div>

            {config.frameStyle !== "none" && (
              <div className="space-y-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/50 p-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-[var(--text)]">
                    {t.frame.textLabel}
                  </label>
                  <input
                    type="text"
                    value={config.frameText}
                    onChange={(e) =>
                      onChangeConfig({ ...config, frameText: e.target.value }, false)
                    }
                    placeholder="SKANERLANG"
                    className={inputClass}
                  />
                </div>

                <StudioSlider
                  label={t.frame.textSize}
                  value={config.frameTextSize}
                  min={12}
                  max={28}
                  unit="px"
                  onChange={(v) =>
                    onChangeConfig({ ...config, frameTextSize: v }, false)
                  }
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <ColorHexInput
                    label={t.frame.frameColor}
                    value={config.frameColor}
                    onChange={(v) =>
                      onChangeConfig({ ...config, frameColor: v }, false)
                    }
                  />
                  <ColorHexInput
                    label={t.frame.textColor}
                    value={config.frameTextColor}
                    onChange={(v) =>
                      onChangeConfig({ ...config, frameTextColor: v }, false)
                    }
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

function ColorHexInput({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (val: string) => void;
}) {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value) ? value : "#0F1412";
  return (
    <div className="space-y-1.5">
      <span className="block text-xs font-semibold text-[var(--text)]">{label}</span>
      <div className="flex items-center gap-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] px-2.5 py-1.5">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value)}
          className="h-7 w-7 shrink-0 cursor-pointer rounded-md border-0 bg-transparent p-0"
        />
        <input
          type="text"
          value={value.toUpperCase()}
          onChange={(e) => {
            const v = e.target.value;
            onChange(v.startsWith("#") ? v : `#${v}`);
          }}
          className="font-mono-code w-full bg-transparent text-xs font-semibold text-[var(--text)] focus:outline-none"
          maxLength={7}
        />
      </div>
    </div>
  );
}
