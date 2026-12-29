import { NextResponse } from "next/server";
import { getServiceSupabase, getPublicSupabase } from "@/lib/supabase";

export async function GET(
  _req: Request,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const sb = getServiceSupabase() ?? getPublicSupabase();
  if (!sb) {
    return NextResponse.json(
      { error: "Dynamic QR service is not configured." },
      { status: 503 }
    );
  }

  const { data: link, error } = await sb
    .from("dynamic_links")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error || !link) {
    return NextResponse.json({ error: "QR link not found" }, { status: 404 });
  }

  if (!link.is_active) {
    return NextResponse.json({ error: "This QR link is paused" }, { status: 410 });
  }

  if (link.expires_at && new Date(link.expires_at).getTime() < Date.now()) {
    return NextResponse.json({ error: "This QR link has expired" }, { status: 410 });
  }

  // Increment scan count & log analytics using service role if available
  const serviceSb = getServiceSupabase();
  if (serviceSb) {
    await Promise.allSettled([
      serviceSb
        .from("dynamic_links")
        .update({ scan_count: (link.scan_count ?? 0) + 1 })
        .eq("id", link.id),
      serviceSb.from("analytics_events").insert({
        event_type: "dynamic_scan",
        qr_type: "dynamic",
        export_format: slug,
      }),
    ]);
  }

  return NextResponse.redirect(link.target_url, { status: 302 });
}
