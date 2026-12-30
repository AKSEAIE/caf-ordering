import { getTranslations } from "next-intl/server";
import { addWorker, removeWorker, setWorkerPassword } from "@/app/staff/(shift)/menu/worker-actions";
import { ActionForm } from "./action-form";
import { PasswordForm, PlainPassword } from "./password-form";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Fold } from "@/components/ui/fold";
import { MIN_PASSWORD } from "@/lib/admin/parse";
import type { Login } from "@/lib/manage/logins";
import { loginLabel } from "@/lib/manage/worker-login";

// An owner's own workers. They work the board and can't open this page.
export async function Workers({ slug, logins }: { slug: string; logins: Login[] }) {
  const t = await getTranslations("staff.manage.workers");
  const workers = logins.filter((l) => !l.isOwner);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-bold">{t("title")}</h2>
      <p>{t("intro")}</p>
      <div>
        {workers.map((worker) => {
          const name = loginLabel(worker.email);
          return (
            <Fold key={worker.userId} title={name}>
              <div className="flex flex-wrap items-end gap-3">
                <PasswordForm userId={worker.userId} action={setWorkerPassword} />
                <ActionForm action={removeWorker} confirm={t("confirmRemove", { name })} quiet className="ms-auto">
                  <input type="hidden" name="user_id" value={worker.userId} />
                  <Button type="submit" variant="secondary" className="text-alert">
                    {t("remove")}
                  </Button>
                </ActionForm>
              </div>
            </Fold>
          );
        })}
        <Fold title={t("add")} icon="plus">
          <ActionForm action={addWorker} resetOnSave className="flex max-w-md flex-col gap-4">
            <Field label={t("login")} hint={t("loginHint", { example: `ali@${slug}` })}>
              <span className="flex items-center gap-2" dir="ltr">
                <input
                  name="login"
                  required
                  maxLength={30}
                  autoCapitalize="none"
                  autoCorrect="off"
                  autoComplete="off"
                  spellCheck={false}
                  className={inputClass}
                />
                <span className="shrink-0">@{slug}</span>
              </span>
            </Field>
            <Field label={t("password")} hint={t("passwordHint", { count: MIN_PASSWORD })}>
              <PlainPassword />
            </Field>
            <Button type="submit" className="self-start">
              {t("add")}
            </Button>
          </ActionForm>
        </Fold>
      </div>
    </section>
  );
}
