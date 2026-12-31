import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { logError } from "@/lib/log";
import type { Database } from "@/lib/supabase/database.types";
import { dbFailure, failed, saved, type ActionState } from "./writes";

// Creating and removing logins needs the admin client (it bypasses row level
// security), so every caller must check who is asking first.
type AdminDb = SupabaseClient<Database>;

export type Login = { userId: string; email: string; isOwner: boolean };

export async function loadLogins(db: AdminDb, cafeteriaId: string): Promise<Login[]> {
  const { data, error } = await db
    .from("staff_users")
    .select("user_id, role, created_at")
    .eq("cafeteria_id", cafeteriaId)
    .order("created_at");
  if (error) throw error;
  // A cafeteria has a handful of logins; look each one up for its email.
  return Promise.all(
    data.map(async (s) => {
      const { data: found } = await db.auth.admin.getUserById(s.user_id);
      return { userId: s.user_id, email: found.user?.email ?? "?", isOwner: s.role === "owner" };
    }),
  );
}

export async function createLogin(
  db: AdminDb,
  cafeteriaId: string,
  email: string,
  password: string,
  takenError: "email_taken" | "login_taken",
): Promise<ActionState> {
  const { data, error } = await db.auth.admin.createUser({ email, password, email_confirm: true });
  if (error) {
    if (error.code === "email_exists") return failed(takenError);
    if (error.code === "weak_password") return failed("weak_password");
    logError("create login", error);
    return failed("generic");
  }
  const link = await db.from("staff_users").insert({ user_id: data.user.id, cafeteria_id: cafeteriaId });
  if (link.error) {
    await db.auth.admin.deleteUser(data.user.id);
    return dbFailure(link.error, "link login");
  }
  return saved();
}

export async function setPassword(db: AdminDb, userId: string, password: string): Promise<ActionState> {
  const { error } = await db.auth.admin.updateUserById(userId, { password });
  if (error?.code === "weak_password") return failed("weak_password");
  return error ? dbFailure(error, "set password") : saved();
}

// Also removes the staff_users row, so access to orders ends at once.
export async function removeLogin(db: AdminDb, userId: string): Promise<ActionState> {
  const { error } = await db.auth.admin.deleteUser(userId);
  return error ? dbFailure(error, "remove login") : saved();
}
