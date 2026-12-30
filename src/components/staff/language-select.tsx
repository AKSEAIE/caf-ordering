"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { setLocale } from "@/i18n/actions";
import { LOCALES } from "@/i18n/locale";

// Each option is shown in its own script, so staff can find theirs without
// reading English.
export function StaffLanguageSelect() {
  const t = useTranslations("common");
  const current = useLocale();
  const [pending, startTransition] = useTransition();

  return (
    <select
      aria-label={t("language")}
      value={current}
      disabled={pending}
      onChange={(e) => {
        const locale = e.target.value;
        startTransition(() => setLocale("staff", locale));
      }}
      className="min-h-11 rounded border border-line-strong bg-white px-3 font-semibold text-ink"
    >
      {LOCALES.staff.map((locale) => (
        <option key={locale} value={locale} lang={locale}>
          {t(`languageName.${locale}`)}
        </option>
      ))}
    </select>
  );
}
