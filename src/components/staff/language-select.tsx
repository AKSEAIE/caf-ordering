"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { setLocale } from "@/i18n/actions";
import { LOCALES } from "@/i18n/locale";

// "Language: Malayalam ▾" from the staff wireframe. Each option is shown in
// its own script so a staff member can find theirs without reading English.
export function StaffLanguageSelect() {
  const t = useTranslations("common");
  const current = useLocale();
  const [pending, startTransition] = useTransition();

  return (
    <label className="flex items-center gap-2 rounded-full bg-white px-3 py-1.5 text-sm shadow-sm">
      <span className="text-neutral-600">{t("language")}</span>
      <select
        value={current}
        disabled={pending}
        onChange={(e) => {
          const locale = e.target.value;
          startTransition(() => setLocale("staff", locale));
        }}
        className="bg-transparent font-medium outline-none"
      >
        {LOCALES.staff.map((locale) => (
          <option key={locale} value={locale} lang={locale}>
            {t(`languageName.${locale}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
