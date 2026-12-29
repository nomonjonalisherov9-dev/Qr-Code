import React from "react";
import { getPublicSupabase, isSupabaseConfigured } from "@/lib/supabase";
import {
  DEFAULT_SITE_SETTINGS,
  FALLBACK_BACKGROUNDS,
  FALLBACK_FAQS,
  FALLBACK_TEMPLATES,
} from "@/lib/fallback-data";
import type { QRTemplateItem, StudioBackground } from "@/types/qr";
import type {
  AnnouncementRecord,
  BackgroundDBRecord,
  FAQRecord,
  SiteSettingsRecord,
  TemplateDBRecord,
} from "@/types/admin";
import { QRCraftStudio } from "@/components/QRCraftStudio";

export const dynamic = "force-dynamic";

async function loadPublicStudioData() {
  const supabaseReady = isSupabaseConfigured();
  const sb = getPublicSupabase();

  if (!sb) {
    return {
      templates: FALLBACK_TEMPLATES,
      backgrounds: FALLBACK_BACKGROUNDS,
      faqs: FALLBACK_FAQS,
      announcements: [] as AnnouncementRecord[],
      settings: DEFAULT_SITE_SETTINGS,
      supabaseReady: false,
    };
  }

  try {
    const nowIso = new Date().toISOString();
    const [tplRes, bgRes, faqRes, annRes, setRes] = await Promise.all([
      sb
        .from("qr_templates")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      sb
        .from("qr_backgrounds")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      sb
        .from("faqs")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      sb
        .from("announcements")
        .select("*")
        .eq("is_active", true)
        .order("created_at", { ascending: false }),
      sb.from("site_settings").select("*").limit(1).maybeSingle(),
    ]);

    const templates: QRTemplateItem[] =
      tplRes.data && tplRes.data.length > 0
        ? (tplRes.data as TemplateDBRecord[]).map((r) => ({
            id: r.id,
            name: r.name,
            description: r.description,
            category: r.category,
            isFeatured: r.is_featured,
            isActive: r.is_active,
            sortOrder: r.sort_order,
            config: r.config ?? {},
          }))
        : FALLBACK_TEMPLATES;

    const backgrounds: StudioBackground[] =
      bgRes.data && bgRes.data.length > 0
        ? (bgRes.data as BackgroundDBRecord[]).map((b) => ({
            id: b.id,
            name: b.name,
            category: b.category,
            type: b.type,
            color1: b.color1,
            color2: b.color2 ?? undefined,
            color3: b.color3 ?? undefined,
            angle: b.angle,
            cssValue: b.css_value,
            grain: b.grain,
            isDarkSurface: b.is_dark_surface,
            recommendedFg: b.recommended_fg,
            sortOrder: b.sort_order,
            isActive: b.is_active,
          }))
        : FALLBACK_BACKGROUNDS;

    const faqs: FAQRecord[] =
      faqRes.data && faqRes.data.length > 0
        ? (faqRes.data as FAQRecord[])
        : FALLBACK_FAQS;

    const announcements: AnnouncementRecord[] = ((annRes.data ?? []) as AnnouncementRecord[]).filter(
      (a) => {
        if (a.starts_at && a.starts_at > nowIso) return false;
        if (a.ends_at && a.ends_at < nowIso) return false;
        return true;
      }
    );

    const settings: SiteSettingsRecord = setRes.data
      ? { ...DEFAULT_SITE_SETTINGS, ...(setRes.data as Partial<SiteSettingsRecord>) }
      : DEFAULT_SITE_SETTINGS;

    return {
      templates,
      backgrounds,
      faqs,
      announcements,
      settings,
      supabaseReady,
    };
  } catch {
    return {
      templates: FALLBACK_TEMPLATES,
      backgrounds: FALLBACK_BACKGROUNDS,
      faqs: FALLBACK_FAQS,
      announcements: [] as AnnouncementRecord[],
      settings: DEFAULT_SITE_SETTINGS,
      supabaseReady,
    };
  }
}

export default async function HomePage() {
  const data = await loadPublicStudioData();
  return (
    <QRCraftStudio
      initialTemplates={data.templates}
      initialBackgrounds={data.backgrounds}
      initialFaqs={data.faqs}
      initialAnnouncements={data.announcements}
      initialSettings={data.settings}
      supabaseReady={data.supabaseReady}
    />
  );
}
