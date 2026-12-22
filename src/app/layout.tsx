import type { Metadata, Viewport } from "next";
import {
  Noto_Sans,
  Noto_Sans_Arabic,
  Noto_Sans_Devanagari,
  Noto_Sans_Malayalam,
} from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { dirFor } from "@/i18n/locale";
import "./globals.css";

// One family per script. The browser picks per glyph via unicode-range,
// so script fonts only download when that script is on screen.
const latin = Noto_Sans({ subsets: ["latin"], variable: "--font-latin" });
const arabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  variable: "--font-arabic",
  preload: false,
});
const devanagari = Noto_Sans_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-devanagari",
  preload: false,
});
const malayalam = Noto_Sans_Malayalam({
  subsets: ["malayalam"],
  variable: "--font-malayalam",
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("common"))("appName") };
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#ffffff",
};

const fontVars = [latin, arabic, devanagari, malayalam]
  .map((f) => f.variable)
  .join(" ");

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      dir={dirFor(locale)}
      className={`${fontVars} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <NextIntlClientProvider>{children}</NextIntlClientProvider>
      </body>
    </html>
  );
}
