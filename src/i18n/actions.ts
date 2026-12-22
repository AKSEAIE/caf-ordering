"use server";

import { cookies } from "next/headers";
import { LOCALE_COOKIE, isLocaleFor, type Area } from "./locale";

export async function setLocale(area: Area, locale: string) {
  if (!isLocaleFor(area, locale)) return;
  (await cookies()).set(LOCALE_COOKIE[area], locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
}
