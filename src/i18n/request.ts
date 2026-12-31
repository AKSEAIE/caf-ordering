import { getRequestConfig } from "next-intl/server";
import { cookies, headers } from "next/headers";
import en from "../messages/en.json";
import { AREA_HEADER, LOCALE_COOKIE, isArea, resolveLocale } from "./locale";
import { withFallback } from "./messages";

export default getRequestConfig(async () => {
  const [h, c] = await Promise.all([headers(), cookies()]);
  // The proxy sets this, but it skips addresses that look like files.
  const asked = h.get(AREA_HEADER);
  const area = isArea(asked) ? asked : "customer";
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
