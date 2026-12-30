"use client";

import { useTranslations } from "next-intl";
import { startTransition, useActionState, type ReactNode } from "react";
import type { AccountState } from "@/app/staff/account-actions";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Notice } from "@/components/ui/notice";
import { MIN_PASSWORD } from "@/lib/admin/parse";

// Title, fields, error, one button. Keeps what was typed when something is
// wrong (React would otherwise empty the form).
export function AccountForm({
  title,
  intro,
  submit,
  action,
  sent,
  children,
}: {
  title: string;
  intro?: string;
  submit: string;
  action: (prev: AccountState, form: FormData) => Promise<AccountState>;
  sent?: (email: string) => ReactNode;
  children?: ReactNode;
}) {
  const t = useTranslations("staff.account");
  const [state, formAction, pending] = useActionState(action, {});

  if (sent && state.sentTo) return sent(state.sentTo);

  return (
    <form
      className="flex w-full flex-col gap-5"
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        startTransition(() => formAction(data));
      }}
    >
      <h1 className="text-2xl font-bold">{title}</h1>
      {intro && <p>{intro}</p>}
      {children}
      {state.error && <Notice tone="error">{t(`errors.${state.error}`)}</Notice>}
      <Button type="submit" size="lg" disabled={pending}>
        {submit}
      </Button>
    </form>
  );
}

export function NewPasswordField() {
  const t = useTranslations("staff.account");
  return (
    <Field label={t("password")} hint={t("passwordHint", { count: MIN_PASSWORD })}>
      <input
        name="password"
        type="password"
        required
        minLength={MIN_PASSWORD}
        autoComplete="new-password"
        dir="ltr"
        className={inputClass}
      />
    </Field>
  );
}
