import { isWorkerEmail } from "@/lib/manage/worker-login";
import { SLUG_RE, isEmail, isReservedSlug, MIN_PASSWORD, slugify } from "@/lib/admin/parse";

// Error codes map to staff.account.errors.* messages.
export type AccountError =
  | "invalid_email"
  | "too_many"
  | "bad_link"
  | "invalid_name"
  | "invalid_phone"
  | "invalid_slug"
  | "slug_taken"
  | "weak_password"
  | "generic";

export type SetupInput = {
  name: string;
  phone: string;
  slug: string;
  accepts_card: boolean;
  password: string;
};

type Parsed<T> = { ok: true; value: T } | { ok: false; error: AccountError };

const text = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const fail = (error: AccountError) => ({ ok: false as const, error });

export function parseEmail(form: FormData): Parsed<string> {
  const email = text(form, "email").toLowerCase();
  return isEmail(email) && !isWorkerEmail(email) ? { ok: true, value: email } : fail("invalid_email");
}

export function parseNewPassword(form: FormData): Parsed<string> {
  const password = String(form.get("password") ?? "");
  return password.length >= MIN_PASSWORD ? { ok: true, value: password } : fail("weak_password");
}

export function parseSetup(form: FormData): Parsed<SetupInput> {
  const name = text(form, "name");
  if (name.length < 1 || name.length > 80) return fail("invalid_name");

  // Customers call this number, so unlike the admin form it is required.
  const phone = text(form, "phone").replace(/[\s-]/g, "");
  if (!/^\+?[0-9]{7,15}$/.test(phone)) return fail("invalid_phone");

  const slug = text(form, "slug").toLowerCase() || slugify(name);
  if (!SLUG_RE.test(slug) || slug.length > 40) return fail("invalid_slug");
  if (isReservedSlug(slug)) return fail("slug_taken");

  const password = parseNewPassword(form);
  if (!password.ok) return password;

  return {
    ok: true,
    value: { name, phone, slug, accepts_card: form.get("accepts_card") === "on", password: password.value },
  };
}
