import { NextResponse } from "next/server";
import { getPublicSupabase } from "@/lib/supabase";

const ALLOWED_EVENTS = new Set([
  "visit",
  "qr_generate",
  "qr_download",
  "qr_copy",
  "bulk_export",
]);

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      event_type?: string;
      qr_type?: string | null;
      export_format?: string | null;
    };

    if (!body.event_type || !ALLOWED_EVENTS.has(body.event_type)) {
      return NextResponse.json({ error: "Invalid event type" }, { status: 400 });
    }

    const sb = getPublicSupabase();
    if (!sb) {
      return NextResponse.json({ ok: true, offline: true });
    }

    // Plain insert without .select() so anon RLS INSERT-only policy works cleanly
    const { error } = await sb.from("analytics_events").insert({
      event_type: body.event_type,
      qr_type: body.qr_type ? String(body.qr_type).slice(0, 40) : null,
      export_format: body.export_format ? String(body.export_format).slice(0, 20) : null,
    });

    if (error) {
      return NextResponse.json({ ok: false }, { status: 200 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ ok: false }, { status: 200 });
  }
}
