import type { Metadata, Viewport } from "next";
import { Anek_Devanagari, Anek_Latin, Anek_Malayalam, Noto_Sans_Arabic } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { dirFor } from "@/i18n/locale";
import "./globals.css";

// Anek covers three of the scripts in one design; it has no Arabic. The browser picks per glyph via unicode-range,
// so script fonts only download when that script is on screen. No adjusted
// fallbacks: those are Arial, which would claim the Arabic letters first.
const latin = Anek_Latin({ subsets: ["latin"], variable: "--font-latin", adjustFontFallback: false });
const arabic = Noto_Sans_Arabic({
  subsets: ["arabic"],
  variable: "--font-arabic",
  preload: false,
});
const devanagari = Anek_Devanagari({
  subsets: ["devanagari"],
  variable: "--font-devanagari",
  adjustFontFallback: false,
  preload: false,
});
const malayalam = Anek_Malayalam({
  subsets: ["malayalam"],
  variable: "--font-malayalam",
  adjustFontFallback: false,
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
