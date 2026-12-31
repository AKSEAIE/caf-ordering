import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { Field, inputClass, labelClass } from "@/components/ui/field";
import { LOCALES } from "@/i18n/locale";
import { MENU_LANGS } from "@/lib/admin/parse";
import type { LocalizedText } from "@/lib/menu";

type SettingsDefaults = {
  name: string;
  phone: string | null;
  delivery_minutes_min: number;
  delivery_minutes_max: number;
  default_staff_lang: string;
  accepts_card: boolean;
};

const checkboxLabel = `flex min-h-12 items-center gap-3 self-end ${labelClass}`;

// What an owner can change. The admin form adds its own fields as children.
export async function SettingsFields({
  value,
  phoneRequired = false,
  children,
}: {
  value?: SettingsDefaults;
  phoneRequired?: boolean;
  children?: ReactNode;
}) {
  const t = await getTranslations("staff.manage.cafeteria");
  const tc = await getTranslations("common.languageName");
  return (
    <div className="grid gap-4 sm:grid-cols-2">
      <Field label={t("name")}>
        <input name="name" required maxLength={80} dir="auto" defaultValue={value?.name} className={inputClass} />
      </Field>
      <Field label={t("phone")}>
        <input name="phone" type="tel" required={phoneRequired} defaultValue={value?.phone ?? ""} dir="ltr" className={inputClass} />
      </Field>
      <fieldset>
        <legend className={`mb-1 ${labelClass}`}>{t("minutes")}</legend>
        <div className="flex items-center gap-2">
          <input
            name="delivery_minutes_min"
            type="number"
            min={1}
            max={240}
            required
            aria-label={t("minMinutes")}
            defaultValue={value?.delivery_minutes_min ?? 20}
            className={inputClass}
          />
          –
          <input
            name="delivery_minutes_max"
            type="number"
            min={1}
            max={240}
            required
            aria-label={t("maxMinutes")}
            defaultValue={value?.delivery_minutes_max ?? 30}
            className={inputClass}
          />
        </div>
      </fieldset>
      <Field label={t("staffLang")}>
        <select name="default_staff_lang" defaultValue={value?.default_staff_lang ?? "en"} className={inputClass}>
          {LOCALES.staff.map((lang) => (
            <option key={lang} value={lang}>
              {tc(lang)}
            </option>
          ))}
        </select>
      </Field>
      <label className={checkboxLabel}>
        <input name="accepts_card" type="checkbox" defaultChecked={value?.accepts_card ?? true} className="size-6 accent-ink" />
        {t("acceptsCard")}
      </label>
      {children}
    </div>
  );
}

// Everything, including the web address and whether it is open.
export async function CafeteriaFields({ value }: { value?: SettingsDefaults & { slug: string; is_open: boolean } }) {
  const t = await getTranslations("admin.cafeteria");
  return (
    <SettingsFields value={value}>
      <label className={checkboxLabel}>
        <input name="is_open" type="checkbox" defaultChecked={value?.is_open ?? true} className="size-6 accent-ink" />
        {t("isOpen")}
      </label>
      <Field label={t("slug")} hint={t("slugHint")}>
        <input
          name="slug"
          maxLength={40}
          pattern="[a-z0-9]+(-[a-z0-9]+)*"
          defaultValue={value?.slug}
          dir="ltr"
          className={inputClass}
        />
      </Field>
    </SettingsFields>
  );
}

// Categories already used, offered while typing so "Juice" and "Juices"
// don't become two. MenuEditor renders the list.
export const CATEGORY_LIST_ID = "menu-categories";

const FOLDED_LANGS = MENU_LANGS.filter((lang) => lang !== "en" && lang !== "ar");

type MenuItemDefaults = {
  name: LocalizedText;
  category: LocalizedText;
  price_aed?: number;
  sort_order: number;
};

// English and Arabic up front; the other languages folded away.
export async function MenuItemFields({ value }: { value?: MenuItemDefaults }) {
  const t = await getTranslations("staff.manage.menu");
  const tc = await getTranslations("common.languageName");
  const name = (lang: string) => (value?.name as Record<string, string> | undefined)?.[lang] ?? "";
  return (
    <>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t("nameEn")}>
          <input name="name_en" required maxLength={80} defaultValue={name("en")} className={inputClass} />
        </Field>
        <Field label={t("nameAr")}>
          <input name="name_ar" maxLength={80} defaultValue={name("ar")} dir="auto" className={inputClass} />
        </Field>
        <Field label={t("categoryEn")}>
          <input
            name="category_en"
            list={CATEGORY_LIST_ID}
            required
            maxLength={80}
            defaultValue={value?.category.en}
            className={inputClass}
          />
        </Field>
        <Field label={t("categoryAr")}>
          <input
            name="category_ar"
            maxLength={80}
            defaultValue={value?.category.ar ?? ""}
            dir="auto"
            className={inputClass}
          />
        </Field>
        <Field label={t("price")}>
          <input
            name="price_aed"
            required
            inputMode="decimal"
            pattern="\d+(\.\d{1,2})?"
            defaultValue={value?.price_aed}
            dir="ltr"
            className={inputClass}
          />
        </Field>
        <Field label={t("sort")}>
          <input name="sort_order" type="number" defaultValue={value?.sort_order ?? 0} className={inputClass} />
        </Field>
      </div>
      <details>
        <summary className="inline-flex min-h-11 items-center underline">{t("otherLanguages")}</summary>
        <div className="mt-2 grid gap-4 sm:grid-cols-3">
          {FOLDED_LANGS.map((lang) => (
            <Field key={lang} label={t("name", { lang: tc(lang) })}>
              <input
                name={`name_${lang}`}
                maxLength={80}
                lang={lang}
                dir="auto"
                defaultValue={name(lang)}
                className={inputClass}
              />
            </Field>
          ))}
        </div>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {FOLDED_LANGS.map((lang) => (
            <Field key={lang} label={t("category", { lang: tc(lang) })}>
              <input
                name={`category_${lang}`}
                maxLength={80}
                lang={lang}
                dir="auto"
                defaultValue={value?.category[lang] ?? ""}
                className={inputClass}
              />
            </Field>
          ))}
        </div>
      </details>
    </>
  );
}
