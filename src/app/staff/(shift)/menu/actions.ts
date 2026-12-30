"use server";

import { redirect } from "next/navigation";
import { parseSettings } from "@/lib/admin/parse";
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
import { getStaffContext } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";

// Writes as the signed-in owner, so the database checks ownership again.
async function requireOwner() {
  const { cafeteria, isOwner } = await getStaffContext();
  if (!cafeteria || !isOwner) redirect("/staff");
  return { db: await createClient(), cafeteriaId: cafeteria.id };
}

export async function addOwnItem(_: ActionState, form: FormData): Promise<ActionState> {
  const { db, cafeteriaId } = await requireOwner();
  return addItem(db, cafeteriaId, form);
}

export async function updateOwnItem(_: ActionState, form: FormData): Promise<ActionState> {
  return updateItem((await requireOwner()).db, form);
}

export async function setOwnItemAvailable(_: ActionState, form: FormData): Promise<ActionState> {
  return setItemAvailable((await requireOwner()).db, form);
}

export async function deleteOwnItem(_: ActionState, form: FormData): Promise<ActionState> {
  return deleteItem((await requireOwner()).db, form);
}

export async function setOpen(_: ActionState, form: FormData): Promise<ActionState> {
  const { db, cafeteriaId } = await requireOwner();
  const { error } = await db
    .from("cafeterias")
    .update({ is_open: form.get("open") === "true" })
    .eq("id", cafeteriaId);
  return error ? dbFailure(error, "open or close") : saved();
}

export async function updateOwnSettings(_: ActionState, form: FormData): Promise<ActionState> {
  const { db, cafeteriaId } = await requireOwner();
  const input = parseSettings(form);
  if (!input.ok) return failed(input.error);
  if (!input.value.phone) return failed("invalid_phone");
  const { error } = await db.from("cafeterias").update(input.value).eq("id", cafeteriaId);
  return error ? dbFailure(error, "update own settings") : saved();
}
