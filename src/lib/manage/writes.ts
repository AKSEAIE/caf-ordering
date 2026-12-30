import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { refresh } from "next/cache";
import { parseMenuItem, type AdminError } from "@/lib/admin/parse";
import type { Database } from "@/lib/supabase/database.types";

// Menu edits shared by the admin and owner pages. The caller's client decides
// what they may touch: admins bypass row level security, owners don't.

export type ActionState = { status: "idle" | "saved" | "error"; error?: AdminError; at?: number };
type Db = SupabaseClient<Database>;

export const saved = (): ActionState => {
  refresh();
  return { status: "saved", at: Date.now() };
};
export const failed = (error: AdminError): ActionState => ({ status: "error", error, at: Date.now() });

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function formId(form: FormData, key = "id"): string {
  const value = String(form.get(key) ?? "");
  if (!UUID.test(value)) throw new Error(`bad ${key}`);
  return value;
}

export function dbFailure(error: { code?: string; message: string }, context: string): ActionState {
  if (error.code === "23505") return failed("slug_taken");
  if (error.message === "menu_full") return failed("menu_full");
  console.error(context, error);
  return failed("generic");
}

export async function addItem(db: Db, cafeteriaId: string, form: FormData): Promise<ActionState> {
  const input = parseMenuItem(form);
  if (!input.ok) return failed(input.error);
  const { error } = await db.from("menu_items").insert({ ...input.value, cafeteria_id: cafeteriaId });
  return error ? dbFailure(error, "add menu item") : saved();
}

export async function updateItem(db: Db, form: FormData): Promise<ActionState> {
  const input = parseMenuItem(form);
  if (!input.ok) return failed(input.error);
  const { error } = await db.from("menu_items").update(input.value).eq("id", formId(form));
  return error ? dbFailure(error, "update menu item") : saved();
}

export async function setItemAvailable(db: Db, form: FormData): Promise<ActionState> {
  const { error } = await db
    .from("menu_items")
    .update({ is_available: form.get("available") === "true" })
    .eq("id", formId(form));
  return error ? dbFailure(error, "toggle menu item") : saved();
}

// Past orders keep their own copy of the name and price (order_items), and
// the link to the menu item becomes null.
export async function deleteItem(db: Db, form: FormData): Promise<ActionState> {
  const { error } = await db.from("menu_items").delete().eq("id", formId(form));
  return error ? dbFailure(error, "delete menu item") : saved();
}
