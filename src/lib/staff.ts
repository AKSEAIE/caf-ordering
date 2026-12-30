import "server-only";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export type StaffContext = {
  userId: string;
  email: string | undefined;
  cafeteria: { id: string; slug: string; name: string; default_staff_lang: string; accepts_card: boolean; is_open: boolean } | null;
};

// The signed-in staff member and their cafeteria (null if the login isn't
// linked to one). Redirects to the login page when signed out.
export async function getStaffContext(): Promise<StaffContext> {
  const supabase = await createClient();
  const { data: claims } = await supabase.auth.getClaims();
  const userId = claims?.claims.sub;
  if (!userId) redirect("/staff/login");

  const { data, error } = await supabase
    .from("staff_users")
    .select("cafeterias(id, slug, name, default_staff_lang, accepts_card, is_open)")
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw error;

  return { userId, email: claims.claims.email, cafeteria: data?.cafeterias ?? null };
}
