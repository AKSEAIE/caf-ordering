import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";
import en from "../messages/en.json";
import { AREA_HEADER, LOCALE_COOKIE, resolveLocale, type Area } from "./locale";
import { withFallback } from "./messages";

export default getRequestConfig(async () => {
  const [h, c] = await Promise.all([headers(), cookies()]);
  const area = (h.get(AREA_HEADER) ?? "customer") as Area;
  const locale = resolveLocale(
    area,
    c.get(LOCALE_COOKIE[area])?.value,
    h.get("accept-language"),
  );

  const messages =
    locale === "en"
      ? en
      : withFallback(en, (await import(`../messages/${locale}.json`)).default);

  return { locale, timeZone: "Asia/Dubai", messages };
});
