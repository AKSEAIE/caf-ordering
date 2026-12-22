"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/require-admin";
import {
  parseCafeteria,
  parseMenuItem,
  parsePassword,
  parseStaffLogin,
  type AdminError,
} from "@/lib/admin/parse";

export type ActionState = { status: "idle" | "saved" | "error"; error?: AdminError; at?: number };

const saved = (): ActionState => {
  refresh();
  return { status: "saved", at: Date.now() };
};
const failed = (error: AdminError): ActionState => ({ status: "error", error, at: Date.now() });
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function id(form: FormData, key = "id"): string {
  const value = String(form.get(key) ?? "");
  if (!UUID.test(value)) throw new Error(`bad ${key}`);
  return value;
}

function dbFailure(error: { code?: string; message: string }, context: string): ActionState {
  if (error.code === "23505") return failed("slug_taken");
  console.error(context, error);
  return failed("generic");
}

// --- Cafeterias ---

export async function createCafeteria(_: ActionState, form: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const input = parseCafeteria(form);
  if (!input.ok) return failed(input.error);
  const { data, error } = await db.from("cafeterias").insert(input.value).select("id").single();
  if (error) return dbFailure(error, "create cafeteria");
  redirect(`/admin/${data.id}`);
}

export async function updateCafeteria(_: ActionState, form: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const input = parseCafeteria(form);
  if (!input.ok) return failed(input.error);
  const { error } = await db.from("cafeterias").update(input.value).eq("id", id(form));
  return error ? dbFailure(error, "update cafeteria") : saved();
}

// --- Menu ---

export async function addMenuItem(_: ActionState, form: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const input = parseMenuItem(form);
  if (!input.ok) return failed(input.error);
  const { error } = await db
    .from("menu_items")
    .insert({ ...input.value, cafeteria_id: id(form, "cafeteria_id") });
  return error ? dbFailure(error, "add menu item") : saved();
}

export async function updateMenuItem(_: ActionState, form: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const input = parseMenuItem(form);
  if (!input.ok) return failed(input.error);
  const { error } = await db.from("menu_items").update(input.value).eq("id", id(form));
  return error ? dbFailure(error, "update menu item") : saved();
}

export async function setMenuItemAvailable(_: ActionState, form: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const { error } = await db
    .from("menu_items")
    .update({ is_available: form.get("available") === "true" })
    .eq("id", id(form));
  return error ? dbFailure(error, "toggle menu item") : saved();
}

// Past orders keep their own copy of the name and price (order_items), and
// the link to the menu item becomes null.
export async function deleteMenuItem(_: ActionState, form: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const { error } = await db.from("menu_items").delete().eq("id", id(form));
  return error ? dbFailure(error, "delete menu item") : saved();
}

// --- Staff logins ---

// Only ever touch auth users that are staff, so a crafted id can't reach
// the admin's own login.
async function isStaffUser(db: Awaited<ReturnType<typeof requireAdmin>>, userId: string) {
  const { data } = await db.from("staff_users").select("user_id").eq("user_id", userId).maybeSingle();
  return data !== null;
}

export async function addStaffLogin(_: ActionState, form: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const input = parseStaffLogin(form);
  if (!input.ok) return failed(input.error);

  const { data, error } = await db.auth.admin.createUser({
    email: input.value.email,
    password: input.value.password,
    email_confirm: true,
  });
  if (error) {
    if (error.code === "email_exists" || error.status === 422) return failed("email_taken");
    console.error("create staff user", error);
    return failed("generic");
  }

  const link = await db
    .from("staff_users")
    .insert({ user_id: data.user.id, cafeteria_id: id(form, "cafeteria_id") });
  if (link.error) {
    await db.auth.admin.deleteUser(data.user.id);
    return dbFailure(link.error, "link staff user");
  }
  return saved();
}

export async function setStaffPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const userId = id(form, "user_id");
  const password = parsePassword(form);
  if (!password.ok) return failed(password.error);
  if (!(await isStaffUser(db, userId))) return failed("generic");
  const { error } = await db.auth.admin.updateUserById(userId, { password: password.value });
  return error ? dbFailure(error, "set staff password") : saved();
}

// Deleting the auth user also removes the staff_users row and ends their
// session at the next token refresh.
export async function removeStaffLogin(_: ActionState, form: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const userId = id(form, "user_id");
  if (!(await isStaffUser(db, userId))) return failed("generic");
  const { error } = await db.auth.admin.deleteUser(userId);
  return error ? dbFailure(error, "remove staff user") : saved();
}
