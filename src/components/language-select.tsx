"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { setLocale } from "@/i18n/actions";
import { LOCALES, type Area } from "@/i18n/locale";

// Each option is shown in its own script, so people can find theirs without
// reading English. Each area keeps its own language.
export function LanguageSelect({ area }: { area: Area }) {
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
        startTransition(() => setLocale(area, locale));
      }}
      className="min-h-11 shrink-0 rounded border border-line-strong bg-white px-3 text-ink"
    >
      {LOCALES[area].map((locale) => (
        <option key={locale} value={locale} lang={locale}>
          {t(`languageName.${locale}`)}
        </option>
      ))}
    </select>
  );
}
