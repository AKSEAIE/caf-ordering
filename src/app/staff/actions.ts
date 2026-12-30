"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { LOCALE_COOKIE, isLocaleFor } from "@/i18n/locale";
import { isAdminEmail } from "@/lib/admin/is-admin";
import { signInEmail } from "@/lib/manage/worker-login";
import { createClient } from "@/lib/supabase/server";

export type SignInState = { error: "invalid" | null };

export async function signIn(_prev: SignInState, form: FormData): Promise<SignInState> {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: signInEmail(String(form.get("email") ?? "")),
    password: String(form.get("password") ?? ""),
  });
  if (error || !data.user) return { error: "invalid" };

  // The admin login page only lets the admin in.
  if (form.get("area") === "admin") {
    if (!isAdminEmail(data.user.email, process.env.ADMIN_EMAIL)) {
      await supabase.auth.signOut();
      return { error: "invalid" };
    }
    redirect("/admin");
  }

  // First sign-in on this device: use the cafeteria's default staff language.
  const jar = await cookies();
  if (!jar.get(LOCALE_COOKIE.staff)) {
    const { data: staff } = await supabase
      .from("staff_users")
      .select("cafeterias(default_staff_lang)")
      .eq("user_id", data.user.id)
      .maybeSingle();
    const lang = staff?.cafeterias?.default_staff_lang;
    if (isLocaleFor("staff", lang)) {
      jar.set(LOCALE_COOKIE.staff, lang, { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax" });
    }
  }

  redirect("/staff");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/staff/login");
}

export async function adminSignOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/admin/login");
}
