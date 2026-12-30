"use server";

import { redirect } from "next/navigation";
import { requireAdmin } from "@/lib/admin/require-admin";
import {
  parseCafeteria,
  parsePassword,
  parseStaffLogin,
} from "@/lib/admin/parse";
import {
  addItem,
  dbFailure,
  deleteItem,
  failed,
  formId,
  saved,
  setItemAvailable,
  updateItem,
  type ActionState,
} from "@/lib/manage/writes";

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
  const { error } = await db.from("cafeterias").update(input.value).eq("id", formId(form));
  return error ? dbFailure(error, "update cafeteria") : saved();
}

// --- Menu ---

export async function addMenuItem(_: ActionState, form: FormData): Promise<ActionState> {
  return addItem(await requireAdmin(), formId(form, "cafeteria_id"), form);
}

export async function updateMenuItem(_: ActionState, form: FormData): Promise<ActionState> {
  return updateItem(await requireAdmin(), form);
}

export async function setMenuItemAvailable(_: ActionState, form: FormData): Promise<ActionState> {
  return setItemAvailable(await requireAdmin(), form);
}

export async function deleteMenuItem(_: ActionState, form: FormData): Promise<ActionState> {
  return deleteItem(await requireAdmin(), form);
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
    .insert({ user_id: data.user.id, cafeteria_id: formId(form, "cafeteria_id") });
  if (link.error) {
    await db.auth.admin.deleteUser(data.user.id);
    return dbFailure(link.error, "link staff user");
  }
  return saved();
}

export async function setStaffPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const userId = formId(form, "user_id");
  const password = parsePassword(form);
  if (!password.ok) return failed(password.error);
  if (!(await isStaffUser(db, userId))) return failed("generic");
  const { error } = await db.auth.admin.updateUserById(userId, { password: password.value });
  return error ? dbFailure(error, "set staff password") : saved();
}

// Owners can edit the menu and settings; staff only work the board.
export async function setStaffRole(_: ActionState, form: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const { error } = await db
    .from("staff_users")
    .update({ role: form.get("role") === "owner" ? "owner" : "staff" })
    .eq("user_id", formId(form, "user_id"));
  return error ? dbFailure(error, "set staff role") : saved();
}

// Deleting the auth user also removes the staff_users row and ends their
// session at the next token refresh.
export async function removeStaffLogin(_: ActionState, form: FormData): Promise<ActionState> {
  const db = await requireAdmin();
  const userId = formId(form, "user_id");
  if (!(await isStaffUser(db, userId))) return failed("generic");
  const { error } = await db.auth.admin.deleteUser(userId);
  return error ? dbFailure(error, "remove staff user") : saved();
}
