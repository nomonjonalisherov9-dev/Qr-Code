import { NextResponse } from "next/server";
import { getPublicSupabase } from "@/lib/supabase";

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as {
      name?: string;
      contact?: string;
      subject?: string;
      message?: string;
    };

    const name = (body.name ?? "").trim();
    const message = (body.message ?? "").trim();
    if (!name || !message) {
      return NextResponse.json(
        { error: "Name and message are required." },
        { status: 400 }
      );
    }

    const sb = getPublicSupabase();
    if (!sb) {
      return NextResponse.json({ ok: true, offline: true });
    }

    // Plain insert without .select() so anon RLS INSERT-only policy never fails
    const { error } = await sb.from("feedback_messages").insert({
      name: name.slice(0, 120),
      contact: (body.contact ?? "").trim().slice(0, 150),
      subject: (body.subject ?? "Umumiy murojaat").trim().slice(0, 160),
      message: message.slice(0, 2000),
      status: "new",
    });

    if (error) {
      return NextResponse.json({ error: "Failed to save message" }, { status: 500 });
    }

    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: "Invalid request" }, { status: 400 });
  }
}
