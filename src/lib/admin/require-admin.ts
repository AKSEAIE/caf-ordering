import "server-only";
import { redirect } from "next/navigation";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "./is-admin";

// Call first in every admin page and action. Returns a client that bypasses
// RLS, so nothing may reach it without passing this check.
export async function requireAdmin() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims.sub) redirect("/admin/login");
  if (!isAdminEmail(data.claims.email, process.env.ADMIN_EMAIL)) redirect("/admin/login");
  return createAdminClient();
}
