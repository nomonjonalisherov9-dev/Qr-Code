import { NextResponse } from "next/server";
import { getClientIp, requireAdminApi, writeAuditLog } from "@/lib/admin-auth";
import { getServiceSupabase } from "@/lib/supabase";

const RESOURCE_TABLE_MAP: Record<string, string> = {
  templates: "qr_templates",
  backgrounds: "qr_backgrounds",
  "dynamic-links": "dynamic_links",
  announcements: "announcements",
  faqs: "faqs",
  feedback: "feedback_messages",
  settings: "site_settings",
  "audit-logs": "admin_audit_logs",
};

const DEFAULT_ORDER_MAP: Record<string, { col: string; asc: boolean }> = {
  templates: { col: "sort_order", asc: true },
  backgrounds: { col: "sort_order", asc: true },
  "dynamic-links": { col: "created_at", asc: false },
  announcements: { col: "created_at", asc: false },
  faqs: { col: "sort_order", asc: true },
  feedback: { col: "created_at", asc: false },
  settings: { col: "id", asc: true },
  "audit-logs": { col: "created_at", asc: false },
};

export async function GET(
  req: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  const { resource } = await context.params;
  const table = RESOURCE_TABLE_MAP[resource];
  if (!table) {
    return NextResponse.json({ error: "Unknown resource" }, { status: 404 });
  }

  const sb = getServiceSupabase();
  if (!sb) {
    return NextResponse.json(
      {
        error: "Supabase service role key is not configured.",
        data: [],
        total: 0,
        offline: true,
      },
      { status: 200 }
    );
  }

  const url = new URL(req.url);
  const sortBy = url.searchParams.get("sortBy") || DEFAULT_ORDER_MAP[resource].col;
  const sortDir = url.searchParams.get("sortDir");
  const ascending = sortDir ? sortDir === "asc" : DEFAULT_ORDER_MAP[resource].asc;

  const { data, error } = await sb
    .from(table)
    .select("*")
    .order(sortBy, { ascending })
    .limit(500);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ data: data ?? [], total: (data ?? []).length });
}

export async function POST(
  req: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  const { resource } = await context.params;
  const table = RESOURCE_TABLE_MAP[resource];
  if (!table || resource === "audit-logs") {
    return NextResponse.json({ error: "Invalid resource" }, { status: 400 });
  }

  const sb = getServiceSupabase();
  if (!sb) {
    return NextResponse.json(
      { error: "Supabase service role is not configured." },
      { status: 503 }
    );
  }

  const ip = getClientIp(req);
  const body = (await req.json()) as Record<string, unknown>;

  // Handle duplicate action for templates
  if (body._action === "duplicate" && typeof body.id === "string") {
    const { data: existing, error: fetchErr } = await sb
      .from(table)
      .select("*")
      .eq("id", body.id)
      .single();
    if (fetchErr || !existing) {
      return NextResponse.json({ error: "Record not found" }, { status: 404 });
    }
    const clone = { ...existing } as Record<string, unknown>;
    delete clone.id;
    delete clone.created_at;
    delete clone.updated_at;
    if (typeof clone.name === "string") {
      clone.name = `${clone.name} (Copy)`;
    }
    const { data: inserted, error: insErr } = await sb
      .from(table)
      .insert(clone)
      .select("*")
      .single();
    if (insErr) {
      return NextResponse.json({ error: insErr.message }, { status: 500 });
    }
    await writeAuditLog("duplicate", resource, String(inserted.id), { from: body.id }, ip);
    return NextResponse.json({ data: inserted });
  }

  const payload = { ...body };
  delete payload.id;
  delete payload.created_at;
  delete payload.updated_at;
  delete payload._action;

  const { data, error } = await sb.from(table).insert(payload).select("*").single();
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeAuditLog("create", resource, String(data.id), payload, ip);
  return NextResponse.json({ data });
}

export async function PATCH(
  req: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  const { resource } = await context.params;
  const table = RESOURCE_TABLE_MAP[resource];
  if (!table || resource === "audit-logs") {
    return NextResponse.json({ error: "Invalid resource" }, { status: 400 });
  }

  const sb = getServiceSupabase();
  if (!sb) {
    return NextResponse.json(
      { error: "Supabase service role is not configured." },
      { status: 503 }
    );
  }

  const ip = getClientIp(req);
  const body = (await req.json()) as Record<string, unknown>;

  // Special case: site_settings singleton upsert
  if (resource === "settings") {
    const id = typeof body.id === "string" ? body.id : "default";
    const updates: Record<string, unknown> = { ...body, id };
    delete updates.updated_at;
    const { data, error } = await sb
      .from(table)
      .upsert(updates, { onConflict: "id" })
      .select("*")
      .single();
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    await writeAuditLog("update", "settings", id, updates, ip);
    return NextResponse.json({ data });
  }

  const id = body.id;
  if (typeof id !== "string" || !id) {
    return NextResponse.json({ error: "Missing id" }, { status: 400 });
  }

  const updates = { ...body };
  delete updates.id;
  delete updates.created_at;
  delete updates.updated_at;

  const { data, error } = await sb
    .from(table)
    .update(updates)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeAuditLog("update", resource, id, updates, ip);
  return NextResponse.json({ data });
}

export async function DELETE(
  req: Request,
  context: { params: Promise<{ resource: string }> }
) {
  const authError = await requireAdminApi();
  if (authError) return authError;

  const { resource } = await context.params;
  const table = RESOURCE_TABLE_MAP[resource];
  if (!table || resource === "settings") {
    return NextResponse.json({ error: "Invalid resource" }, { status: 400 });
  }

  const sb = getServiceSupabase();
  if (!sb) {
    return NextResponse.json(
      { error: "Supabase service role is not configured." },
      { status: 503 }
    );
  }

  const ip = getClientIp(req);
  const body = (await req.json()) as {
    id?: string;
    ids?: string[];
    clearAll?: boolean;
  };

  if (resource === "audit-logs" && body.clearAll) {
    const { error } = await sb
      .from(table)
      .delete()
      .neq("id", "00000000-0000-0000-0000-000000000000");
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  }

  const ids = body.ids?.length ? body.ids : body.id ? [body.id] : [];
  if (ids.length === 0) {
    return NextResponse.json({ error: "Missing id or ids" }, { status: 400 });
  }

  const { error } = await sb.from(table).delete().in("id", ids);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  await writeAuditLog(
    ids.length > 1 ? "bulk_delete" : "delete",
    resource,
    ids.length === 1 ? ids[0] : null,
    { count: ids.length, ids },
    ip
  );
  return NextResponse.json({ ok: true, deletedCount: ids.length });
}
