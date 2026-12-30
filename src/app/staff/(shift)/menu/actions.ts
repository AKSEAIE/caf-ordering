"use server";

import { parseSettings } from "@/lib/admin/parse";
import { requireOwner } from "@/lib/manage/require-owner";
import {
  addItem,
  dbFailure,
  deleteItem,
  failed,
  saved,
  setItemAvailable,
  updateItem,
  type ActionState,
} from "@/lib/manage/writes";
import { createClient } from "@/lib/supabase/server";

// Writes as the signed-in owner, so the database checks ownership again.
async function ownerDb() {
  const { cafeteria } = await requireOwner();
  return { db: await createClient(), cafeteriaId: cafeteria.id };
}

export async function addOwnItem(_: ActionState, form: FormData): Promise<ActionState> {
  const { db, cafeteriaId } = await ownerDb();
  return addItem(db, cafeteriaId, form);
}

export async function updateOwnItem(_: ActionState, form: FormData): Promise<ActionState> {
  return updateItem((await ownerDb()).db, form);
}

export async function setOwnItemAvailable(_: ActionState, form: FormData): Promise<ActionState> {
  return setItemAvailable((await ownerDb()).db, form);
}

export async function deleteOwnItem(_: ActionState, form: FormData): Promise<ActionState> {
  return deleteItem((await ownerDb()).db, form);
}

export async function setOpen(_: ActionState, form: FormData): Promise<ActionState> {
  const { db, cafeteriaId } = await ownerDb();
  const { error } = await db
    .from("cafeterias")
    .update({ is_open: form.get("open") === "true" })
    .eq("id", cafeteriaId);
  return error ? dbFailure(error, "open or close") : saved();
}

export async function updateOwnSettings(_: ActionState, form: FormData): Promise<ActionState> {
  const { db, cafeteriaId } = await ownerDb();
  const input = parseSettings(form);
  if (!input.ok) return failed(input.error);
  if (!input.value.phone) return failed("invalid_phone");
  const { error } = await db.from("cafeterias").update(input.value).eq("id", cafeteriaId);
  return error ? dbFailure(error, "update own settings") : saved();
}
