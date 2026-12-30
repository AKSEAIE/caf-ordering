import { getTranslations } from "next-intl/server";
import { LOCALES } from "@/i18n/locale";
import type { LocalizedText } from "@/lib/menu";

export const inputClass =
  "w-full rounded-md border border-neutral-300 bg-white px-2.5 py-1.5 outline-none focus:ring-2 focus:ring-blue-500";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="flex min-w-0 flex-col gap-1 text-sm font-medium text-neutral-700">
      {label}
      {children}
      {hint && <span className="text-xs font-normal text-neutral-500">{hint}</span>}
    </label>
  );
}

type CafeteriaDefaults = {
  name: string;
  slug: string;
  phone: string | null;
  delivery_minutes_min: number;
  delivery_minutes_max: number;
  default_staff_lang: string;
  is_open: boolean;
  accepts_card: boolean;
};

export async function CafeteriaFields({ value }: { value?: CafeteriaDefaults }) {
  const t = await getTranslations("admin.cafeteria");
  const tc = await getTranslations("common.languageName");
  return (
    <div className="grid gap-3 sm:grid-cols-2">
      <Field label={t("name")}>
        <input name="name" required maxLength={80} defaultValue={value?.name} className={inputClass} />
      </Field>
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
      <Field label={t("phone")}>
        <input name="phone" type="tel" defaultValue={value?.phone ?? ""} dir="ltr" className={inputClass} />
      </Field>
      <fieldset className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
        <legend className="mb-1">{t("minutes")}</legend>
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
      <label className="flex items-center gap-2 self-end pb-1.5 text-sm font-medium">
        <input name="is_open" type="checkbox" defaultChecked={value?.is_open ?? true} className="size-5" />
        {t("isOpen")}
      </label>
      <label className="flex items-center gap-2 self-end pb-1.5 text-sm font-medium">
        <input name="accepts_card" type="checkbox" defaultChecked={value?.accepts_card ?? true} className="size-5" />
        {t("acceptsCard")}
      </label>
    </div>
  );
}

type MenuItemDefaults = {
  name: LocalizedText;
  category: LocalizedText;
  price_aed?: number;
  sort_order: number;
};

// English and Arabic up front (customers see them); staff languages folded away.
export async function MenuItemFields({ value }: { value?: MenuItemDefaults }) {
  const t = await getTranslations("admin.menu");
  const tc = await getTranslations("common.languageName");
  const name = (lang: string) => (value?.name as Record<string, string> | undefined)?.[lang] ?? "";
  return (
    <>
      <div className="grid gap-2 sm:grid-cols-[2fr_2fr_1.5fr_1.5fr_6rem_4.5rem]">
        <Field label={t("nameEn")}>
          <input name="name_en" required maxLength={80} defaultValue={name("en")} className={inputClass} />
        </Field>
        <Field label={t("nameAr")}>
          <input name="name_ar" maxLength={80} defaultValue={name("ar")} dir="auto" className={inputClass} />
        </Field>
        <Field label={t("categoryEn")}>
          <input
            name="category_en"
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
      <details className="text-sm">
        <summary className="cursor-pointer text-neutral-600">{t("staffNames")}</summary>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {LOCALES.staff
            .filter((lang) => lang !== "en")
            .map((lang) => (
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
      </details>
    </>
  );
}
