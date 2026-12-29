import type { QRConfig } from "./qr";

export type Locale = "uz" | "ru" | "en";
export type Theme = "light" | "dark";

export interface DynamicLinkRecord {
  id: string;
  slug: string;
  title: string;
  target_url: string;
  scan_count: number;
  is_active: boolean;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface AnnouncementRecord {
  id: string;
  title_uz: string;
  title_ru: string;
  title_en: string;
  message_uz: string;
  message_ru: string;
  message_en: string;
  type: "info" | "promo" | "warning";
  cta_label_uz: string | null;
  cta_label_ru: string | null;
  cta_label_en: string | null;
  cta_url: string | null;
  starts_at: string | null;
  ends_at: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface FAQRecord {
  id: string;
  question_uz: string;
  question_ru: string;
  question_en: string;
  answer_uz: string;
  answer_ru: string;
  answer_en: string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface FeedbackRecord {
  id: string;
  name: string;
  contact: string;
  subject: string;
  message: string;
  status: "new" | "read" | "resolved";
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface SiteSettingsRecord {
  id: string;
  site_name: string;
  default_locale: Locale;
  default_theme: Theme;
  maintenance_mode: boolean;
  allow_public_dynamic_qr: boolean;
  max_logo_size_mb: number;
  footer_author: string;
  footer_telegram_handle: string;
  footer_telegram_url: string;
  updated_at?: string;
}

export interface TemplateDBRecord {
  id: string;
  name: string;
  description: string;
  category: "business" | "cafe" | "wifi" | "telegram" | "social" | "minimal";
  config: Partial<QRConfig>;
  is_featured: boolean;
  is_active: boolean;
  sort_order: number;
  created_at?: string;
  updated_at?: string;
}

export interface BackgroundDBRecord {
  id: string;
  name: string;
  category: "minimal" | "gradient" | "dark" | "warm" | "cool" | "texture";
  type: "solid" | "linear" | "radial" | "transparent";
  color1: string;
  color2: string | null;
  color3: string | null;
  angle: number;
  css_value: string;
  grain: boolean;
  is_dark_surface: boolean;
  recommended_fg: string;
  sort_order: number;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface AuditLogRecord {
  id: string;
  action: string;
  entity_type: string;
  entity_id: string | null;
  details: Record<string, unknown> | null;
  ip_address: string | null;
  created_at: string;
}

export interface AnalyticsSummary {
  totals: {
    visits: number;
    qrGenerated: number;
    downloads: number;
    copies: number;
    dynamicScans: number;
  };
  growth: {
    today: number;
    week: number;
    month: number;
  };
  dailySeries: Array<{
    date: string;
    visits: number;
    generated: number;
    downloads: number;
  }>;
  topTypes: Array<{ name: string; count: number }>;
  exportFormats: Array<{ name: string; count: number }>;
  recentEvents: Array<{
    id: string;
    event_type: string;
    qr_type: string | null;
    export_format: string | null;
    created_at: string;
  }>;
}
