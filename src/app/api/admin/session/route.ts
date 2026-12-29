import { NextResponse } from "next/server";
import { isAdminAuthenticated, isAdminEnvConfigured } from "@/lib/admin-auth";
import { getServiceSupabase } from "@/lib/supabase";

export async function GET() {
  const envConfigured = isAdminEnvConfigured();
  const authenticated = await isAdminAuthenticated();
  const supabaseConfigured = Boolean(getServiceSupabase());
  return NextResponse.json({
    authenticated,
    envConfigured,
    supabaseConfigured,
  });
}
