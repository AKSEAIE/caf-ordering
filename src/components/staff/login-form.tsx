"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { signIn, type SignInState } from "@/app/staff/actions";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";

const INITIAL: SignInState = { error: null };

export function LoginForm({ area = "staff" }: { area?: "staff" | "admin" }) {
  const t = useTranslations("staff.login");
  const ta = useTranslations("admin");
  const [state, action, pending] = useActionState(signIn, INITIAL);

  return (
    <form action={action} className="flex w-full flex-col gap-5">
      <h1 className="text-2xl font-bold">{area === "admin" ? ta("loginTitle") : t("title")}</h1>
      <input type="hidden" name="area" value={area} />
      <Field label={t("email")}>
        <input name="email" type="email" required autoComplete="username" dir="ltr" className={inputClass} />
      </Field>
      <Field label={t("password")}>
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          dir="ltr"
          className={inputClass}
        />
      </Field>
      {state.error && <Notice tone="error">{t("invalid")}</Notice>}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
