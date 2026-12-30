"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { sendLink } from "@/app/staff/account-actions";
import { Field, inputClass } from "@/components/ui/field";
import { AccountForm } from "./account-form";

export function EmailLinkForm({ mode }: { mode: "new" | "forgot" }) {
  const t = useTranslations("staff.account");

  return (
    <>
      <AccountForm
        title={t(`${mode}.title`)}
        intro={t(`${mode}.intro`)}
        submit={t("sendLink")}
        action={sendLink}
        sent={(email) => (
          <div className="flex flex-col gap-3" role="status">
            <h1 className="text-2xl font-bold">{t("sent.title")}</h1>
            <p>{t.rich(`sent.${mode}`, { email, b: (text) => <bdi className="font-semibold">{text}</bdi> })}</p>
            <p>{t("sent.missing")}</p>
          </div>
        )}
      >
        <input type="hidden" name="mode" value={mode} />
        <Field label={t("email")}>
          <input name="email" type="email" required autoComplete="email" dir="ltr" className={inputClass} />
        </Field>
      </AccountForm>
      <Link href="/staff/login" className="inline-flex min-h-11 items-center underline">
        {t("backToSignIn")}
      </Link>
    </>
  );
}
