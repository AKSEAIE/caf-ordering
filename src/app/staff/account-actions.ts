"use server";

import { getLocale } from "next-intl/server";
import { redirect } from "next/navigation";
import { logError } from "@/lib/log";
import { getStaffContext } from "@/lib/staff";
import { parseEmail, parseNewPassword, parseSetup, type AccountError } from "@/lib/signup/parse";
import { createClient } from "@/lib/supabase/server";

export type AccountState = { error?: AccountError; sentTo?: string };

// Emails a one-time link. No password is asked for yet: until the link is
// opened we can't know the address belongs to whoever typed it.
// The answer is the same whether or not the address has an account.
export async function sendLink(_: AccountState, form: FormData): Promise<AccountState> {
  const email = parseEmail(form);
  if (!email.ok) return { error: email.error };

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithOtp({
    email: email.value,
    options: { shouldCreateUser: form.get("mode") === "new" },
  });
  if (error && error.code !== "otp_disabled") {
    if (error.status === 429) return { error: "too_many" };
    if (error.code === "email_address_invalid") return { error: "invalid_email" };
    logError("send link", error);
    return { error: "generic" };
  }
  return { sentTo: email.value };
}

// Behind a button, not on page load: mail scanners open links, and that
// would use up the one-time link before the person gets to it.
export async function confirmLink(_: AccountState, form: FormData): Promise<AccountState> {
  const supabase = await createClient();
  const { error } = await supabase.auth.verifyOtp({
    token_hash: String(form.get("token_hash") ?? ""),
    type: "email",
  });
  if (error) return { error: "bad_link" };

  // Already has a cafeteria, so they came here because of a lost password.
  const { cafeteria } = await getStaffContext();
  redirect(cafeteria ? "/staff/password" : "/staff/setup");
}

async function savePassword(password: string): Promise<AccountError | null> {
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });
  // Same password again (a second try at the form) is fine.
  if (!error || error.code === "same_password") return null;
  if (error.code === "weak_password") return "weak_password";
  logError("save password", error);
  return "generic";
}

export async function setPassword(_: AccountState, form: FormData): Promise<AccountState> {
  const password = parseNewPassword(form);
  if (!password.ok) return { error: password.error };
  const error = await savePassword(password.value);
  if (error) return { error };
  redirect("/staff");
}

export async function createOwnCafeteria(_: AccountState, form: FormData): Promise<AccountState> {
  const { cafeteria } = await getStaffContext();
  if (cafeteria) redirect("/staff");

  const input = parseSetup(form);
  if (!input.ok) return { error: input.error };
  const { name, slug, phone, accepts_card, password } = input.value;

  const passwordError = await savePassword(password);
  if (passwordError) return { error: passwordError };

  const supabase = await createClient();
  const { error } = await supabase.rpc("create_own_cafeteria", {
    p_name: name,
    p_slug: slug,
    p_phone: phone,
    p_staff_lang: await getLocale(),
    p_accepts_card: accepts_card,
  });
  if (error && error.message !== "already_linked") {
    if (error.code === "23505" && error.message.includes("slug")) return { error: "slug_taken" };
    logError("create own cafeteria", error);
    return { error: "generic" };
  }
  redirect("/staff/menu");
}
