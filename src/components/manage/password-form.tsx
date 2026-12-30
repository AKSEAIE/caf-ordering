import { getTranslations } from "next-intl/server";
import { ActionForm } from "./action-form";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { MIN_PASSWORD } from "@/lib/admin/parse";
import type { ActionState } from "@/lib/manage/writes";

// Shown as plain text on purpose: it is read out or written down for a worker.
export function PlainPassword() {
  return (
    <input
      name="password"
      type="text"
      required
      minLength={MIN_PASSWORD}
      autoComplete="off"
      dir="ltr"
      className={inputClass}
    />
  );
}

export async function PasswordForm({
  userId,
  action,
}: {
  userId: string;
  action: (prev: ActionState, form: FormData) => Promise<ActionState>;
}) {
  const t = await getTranslations("staff.manage.workers");
  return (
    <ActionForm action={action} resetOnSave className="flex flex-wrap items-end gap-3">
      <input type="hidden" name="user_id" value={userId} />
      <Field label={t("newPassword")}>
        <PlainPassword />
      </Field>
      <Button type="submit" className="min-h-12">
        {t("setPassword")}
      </Button>
    </ActionForm>
  );
}
