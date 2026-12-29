import { NextResponse } from "next/server";
import { requireAdminApi } from "@/lib/admin-auth";
import { getServiceSupabase } from "@/lib/supabase";
import type { AnalyticsSummary } from "@/types/admin";

function pctGrowth(current: number, previous: number): number {
  if (previous === 0) return current > 0 ? 100 : 0;
  return Math.round(((current - previous) / previous) * 100);
}

export async function GET() {
  const authError = await requireAdminApi();
  if (authError) return authError;

  const sb = getServiceSupabase();
  if (!sb) {
    const empty: AnalyticsSummary = {
      totals: { visits: 0, qrGenerated: 0, downloads: 0, copies: 0, dynamicScans: 0 },
      growth: { today: 0, week: 0, month: 0 },
      dailySeries: [],
      topTypes: [],
      exportFormats: [],
      recentEvents: [],
    };
    return NextResponse.json({ data: empty, offline: true });
  }

  const since60d = new Date(Date.now() - 1000 * 60 * 60 * 24 * 60).toISOString();

  const [eventsRes, linksRes] = await Promise.all([
    sb
      .from("analytics_events")
      .select("id, event_type, qr_type, export_format, created_at")
      .gte("created_at", since60d)
      .order("created_at", { ascending: false })
      .limit(10000),
    sb.from("dynamic_links").select("scan_count"),
  ]);

  const events = eventsRes.data ?? [];
  const totalDynamicFromLinks = (linksRes.data ?? []).reduce(
    (sum, r) => sum + (Number(r.scan_count) || 0),
    0
  );

  let visits = 0;
  let qrGenerated = 0;
  let downloads = 0;
  let copies = 0;
  let dynamicEventScans = 0;

  const now = Date.now();
  const dayMs = 1000 * 60 * 60 * 24;

  let todayCount = 0;
  let yesterdayCount = 0;
  let thisWeekCount = 0;
  let prevWeekCount = 0;
  let thisMonthCount = 0;
  let prevMonthCount = 0;

  const typeCounts = new Map<string, number>();
  const formatCounts = new Map<string, number>();
  const dailyMap = new Map<
    string,
    { date: string; visits: number; generated: number; downloads: number }
  >();

  // Seed last 14 days
  for (let i = 13; i >= 0; i--) {
    const d = new Date(now - i * dayMs);
    const key = d.toISOString().slice(0, 10);
    dailyMap.set(key, {
      date: key.slice(5),
      visits: 0,
      generated: 0,
      downloads: 0,
    });
  }

  for (const ev of events) {
    const ts = new Date(ev.created_at).getTime();
    const age = now - ts;

    if (age <= dayMs) todayCount++;
    else if (age <= dayMs * 2) yesterdayCount++;

    if (age <= dayMs * 7) thisWeekCount++;
    else if (age <= dayMs * 14) prevWeekCount++;

    if (age <= dayMs * 30) thisMonthCount++;
    else if (age <= dayMs * 60) prevMonthCount++;

    if (ev.event_type === "visit") visits++;
    else if (ev.event_type === "qr_generate") qrGenerated++;
    else if (ev.event_type === "qr_download" || ev.event_type === "bulk_export")
      downloads++;
    else if (ev.event_type === "qr_copy") copies++;
    else if (ev.event_type === "dynamic_scan") dynamicEventScans++;

    if (ev.qr_type) {
      typeCounts.set(ev.qr_type, (typeCounts.get(ev.qr_type) ?? 0) + 1);
    }
    if (ev.export_format && ev.event_type !== "dynamic_scan") {
      const fmt = ev.export_format.toUpperCase();
      formatCounts.set(fmt, (formatCounts.get(fmt) ?? 0) + 1);
    }

    const dayKey = ev.created_at.slice(0, 10);
    const bucket = dailyMap.get(dayKey);
    if (bucket) {
      if (ev.event_type === "visit") bucket.visits++;
      if (ev.event_type === "qr_generate") bucket.generated++;
      if (ev.event_type === "qr_download" || ev.event_type === "bulk_export")
        bucket.downloads++;
    }
  }

  const summary: AnalyticsSummary = {
    totals: {
      visits,
      qrGenerated,
      downloads,
      copies,
      dynamicScans: Math.max(totalDynamicFromLinks, dynamicEventScans),
    },
    growth: {
      today: pctGrowth(todayCount, yesterdayCount),
      week: pctGrowth(thisWeekCount, prevWeekCount),
      month: pctGrowth(thisMonthCount, prevMonthCount),
    },
    dailySeries: Array.from(dailyMap.values()),
    topTypes: Array.from(typeCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8),
    exportFormats: Array.from(formatCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
    recentEvents: events.slice(0, 15),
  };

  return NextResponse.json({ data: summary });
}
