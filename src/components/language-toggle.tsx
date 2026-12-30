"use client";

import { useLocale, useTranslations } from "next-intl";
import { useTransition } from "react";
import { setLocale } from "@/i18n/actions";
import { LOCALES, type Area } from "@/i18n/locale";

// Two languages, so one button is enough: it names the other one.
// Each area keeps its own language.
export function LanguageToggle({ area }: { area: Area }) {
  const t = useTranslations("common");
  const current = useLocale();
  const [pending, startTransition] = useTransition();

  return (
    <div role="group" aria-label={t("language")} className="flex shrink-0 gap-2">
      {LOCALES[area]
        .filter((locale) => locale !== current)
        .map((locale) => (
          <button
            key={locale}
            type="button"
            lang={locale}
            disabled={pending}
            onClick={() => startTransition(() => setLocale(area, locale))}
            className="min-h-11 min-w-11 rounded border border-white/60 px-3 font-semibold hover:bg-sign-hover"
          >
            {t(`languageName.${locale}`)}
          </button>
        ))}
    </div>
  );
}
