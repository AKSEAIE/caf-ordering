"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { signIn, type SignInState } from "@/app/staff/actions";
import { Button } from "@/components/ui/button";

const INITIAL: SignInState = { error: null };

export function LoginForm({ area = "staff" }: { area?: "staff" | "admin" }) {
  const t = useTranslations("staff.login");
  const ta = useTranslations("admin");
  const [state, action, pending] = useActionState(signIn, INITIAL);

  const field =
    "w-full rounded-lg border border-neutral-300 px-3 py-3 text-lg outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <form action={action} className="flex w-full max-w-sm flex-col gap-4 rounded-2xl bg-white p-6 shadow">
      <h1 className="text-2xl font-bold">{area === "admin" ? ta("loginTitle") : t("title")}</h1>
      <input type="hidden" name="area" value={area} />
      <label className="flex flex-col gap-1 font-medium">
        {t("email")}
        <input name="email" type="email" required autoComplete="username" dir="ltr" className={field} />
      </label>
      <label className="flex flex-col gap-1 font-medium">
        {t("password")}
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          dir="ltr"
          className={field}
        />
      </label>
      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-red-700">
          {t("invalid")}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending}>
        {pending ? t("submitting") : t("submit")}
      </Button>
    </form>
  );
}
