"use client";

import { useTranslations } from "next-intl";
import { useState } from "react";
import { createOwnCafeteria } from "@/app/staff/account-actions";
import { Field, inputClass, labelClass } from "@/components/ui/field";
import { slugify } from "@/lib/admin/parse";
import { AccountForm, NewPasswordField } from "./account-form";

export function SetupForm({ host }: { host: string }) {
  const t = useTranslations("staff.account");
  const [name, setName] = useState("");
  // Follows the name until the owner types their own.
  const [ownSlug, setOwnSlug] = useState<string | null>(null);
  const slug = ownSlug ?? slugify(name);

  return (
    <AccountForm title={t("setup.title")} submit={t("setup.submit")} action={createOwnCafeteria}>
      <Field label={t("setup.name")}>
        <input
          name="name"
          required
          maxLength={80}
          dir="auto"
          value={name}
          onChange={(e) => setName(e.target.value)}
          className={inputClass}
        />
      </Field>
      <Field label={t("setup.phone")}>
        <input name="phone" type="tel" required autoComplete="tel" dir="ltr" className={inputClass} />
      </Field>
      <div>
        <Field label={t("setup.slug")} hint={t("setup.slugHint")}>
          <input
            name="slug"
            required
            maxLength={40}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
            dir="ltr"
            value={slug}
            onChange={(e) => setOwnSlug(e.target.value.toLowerCase().replace(/\s/g, "-"))}
            className={inputClass}
          />
        </Field>
        {slug && (
          <p className="mt-1 font-semibold break-all" dir="ltr">
            {host}/{slug}
          </p>
        )}
      </div>
      <label className={`flex min-h-12 items-center gap-3 ${labelClass}`}>
        <input name="accepts_card" type="checkbox" className="size-6 accent-ink" />
        {t("setup.acceptsCard")}
      </label>
      <NewPasswordField />
    </AccountForm>
  );
}
