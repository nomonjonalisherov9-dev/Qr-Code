import crypto from "crypto";
import { NextResponse } from "next/server";
import { getServiceSupabase } from "@/lib/supabase";

function isValidHttpUrl(str: string): boolean {
  try {
    const u = new URL(str);
    return u.protocol === "http:" || u.protocol === "https:";
  } catch {
    return false;
  }
}

export async function POST(req: Request) {
  const sb = getServiceSupabase();
  if (!sb) {
    return NextResponse.json(
      { error: "Supabase service role is not configured for Dynamic QR." },
      { status: 503 }
    );
  }

  try {
    const { data: settings } = await sb
      .from("site_settings")
      .select("allow_public_dynamic_qr")
      .limit(1)
      .maybeSingle();

    if (settings && settings.allow_public_dynamic_qr === false) {
      return NextResponse.json(
        { error: "Public dynamic QR creation is disabled by administrator." },
        { status: 403 }
      );
    }

    const body = (await req.json()) as {
      title?: string;
      slug?: string;
      target_url?: string;
    };

    const targetUrl = (body.target_url ?? "").trim();
    if (!isValidHttpUrl(targetUrl)) {
      return NextResponse.json(
        { error: "Valid http:// or https:// URL is required." },
        { status: 400 }
      );
    }

    const cleanSlug =
      (body.slug ?? "")
        .toLowerCase()
        .replace(/[^a-z0-9-_]/g, "")
        .slice(0, 40) || crypto.randomBytes(4).toString("hex");

    const { data, error } = await sb
      .from("dynamic_links")
      .insert({
        slug: cleanSlug,
        title: (body.title ?? "Dynamic QR").trim().slice(0, 120),
        target_url: targetUrl,
        is_active: true,
        scan_count: 0,
      })
      .select("*")
      .single();

    if (error) {
      if (error.code === "23505") {
        return NextResponse.json(
          { error: "Bu slug allaqachon band. Boshqa nom tanlang." },
          { status: 409 }
        );
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ data });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
