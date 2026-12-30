"use server";

import { parsePassword } from "@/lib/admin/parse";
import { requireOwner } from "@/lib/manage/require-owner";
import { createLogin, removeLogin, setPassword } from "@/lib/manage/logins";
import { parseWorkerName, workerEmail } from "@/lib/manage/worker-login";
import { failed, formId, type ActionState } from "@/lib/manage/writes";
import { createAdminClient } from "@/lib/supabase/admin";

const MAX_LOGINS = 20;

export async function addWorker(_: ActionState, form: FormData): Promise<ActionState> {
  const { cafeteria } = await requireOwner();
  const name = parseWorkerName(String(form.get("login") ?? ""));
  if (!name) return failed("invalid_login");
  const password = parsePassword(form);
  if (!password.ok) return failed(password.error);

  const db = createAdminClient();
  const { count, error } = await db
    .from("staff_users")
    .select("*", { count: "exact", head: true })
    .eq("cafeteria_id", cafeteria.id);
  if (error || count === null) return failed("generic");
  if (count >= MAX_LOGINS) return failed("too_many_logins");
  return createLogin(db, cafeteria.id, workerEmail(name, cafeteria.slug), password.value, "login_taken");
}

// The admin client can reach any account, so first make sure this one is a
// worker (not an owner) at the caller's own cafeteria.
async function ownWorker(form: FormData) {
  const { cafeteria } = await requireOwner();
  const db = createAdminClient();
  const { data } = await db
    .from("staff_users")
    .select("user_id")
    .eq("user_id", formId(form, "user_id"))
    .eq("cafeteria_id", cafeteria.id)
    .eq("role", "staff")
    .maybeSingle();
  return data ? { db, userId: data.user_id } : null;
}

export async function setWorkerPassword(_: ActionState, form: FormData): Promise<ActionState> {
  const worker = await ownWorker(form);
  if (!worker) return failed("generic");
  const password = parsePassword(form);
  return password.ok ? setPassword(worker.db, worker.userId, password.value) : failed(password.error);
}

export async function removeWorker(_: ActionState, form: FormData): Promise<ActionState> {
  const worker = await ownWorker(form);
  return worker ? removeLogin(worker.db, worker.userId) : failed("generic");
}
