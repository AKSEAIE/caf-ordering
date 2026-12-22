"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { setLocale } from "@/i18n/actions";
import { LOCALES, type Area } from "@/i18n/locale";

// Segmented switch, e.g. "EN | عربي". Each area keeps its own language.
export function LanguageToggle({ area }: { area: Area }) {
  const t = useTranslations("common");
  const current = useLocale();
  const [pending, startTransition] = useTransition();

  return (
    <div
      role="group"
      aria-label={t("language")}
      className="flex shrink-0 items-center rounded-full bg-white p-0.5 text-sm shadow-sm"
    >
      {LOCALES[area].map((locale) => (
        <button
          key={locale}
          type="button"
          lang={locale}
          aria-pressed={locale === current}
          disabled={pending}
          onClick={() => startTransition(() => setLocale(area, locale))}
          className={`rounded-full px-3 py-1 ${
            locale === current ? "bg-neutral-900 text-white" : "text-neutral-700"
          }`}
        >
          {t(`languageName.${locale}`)}
        </button>
      ))}
    </div>
  );
}
