import React from "react";
import { isAdminAuthenticated, isAdminEnvConfigured } from "@/lib/admin-auth";
import { getServiceSupabase } from "@/lib/supabase";
import { AdminShell } from "@/components/admin/AdminShell";

export const dynamic = "force-dynamic";

export default async function AdminPage() {
  const [authenticated, envConfigured] = await Promise.all([
    isAdminAuthenticated(),
    Promise.resolve(isAdminEnvConfigured()),
  ]);
  const supabaseConfigured = Boolean(getServiceSupabase());

  return (
    <AdminShell
      initialAuthenticated={authenticated}
      envConfigured={envConfigured}
      supabaseConfigured={supabaseConfigured}
    />
  );
}
