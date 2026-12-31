import type { Metadata, Viewport } from "next";
import { IBM_Plex_Sans, IBM_Plex_Sans_Arabic, IBM_Plex_Sans_Devanagari, Noto_Sans_Malayalam } from "next/font/google";
import { NextIntlClientProvider } from "next-intl";
import { getLocale, getTranslations } from "next-intl/server";
import { headers } from "next/headers";
import { AREA_HEADER, dirFor } from "@/i18n/locale";
import "./globals.css";

// One family for three scripts; Plex has no Malayalam, so Noto covers it.
// Regular weight only: the design has no bold (docs/DESIGN.md). The browser
// picks per glyph via unicode-range, so a script's font only downloads when
// that script is on screen. No adjusted fallbacks: those are Arial, which
// would claim the Arabic letters first.
const latin = IBM_Plex_Sans({ subsets: ["latin"], weight: "400", variable: "--font-latin", adjustFontFallback: false });
const arabic = IBM_Plex_Sans_Arabic({
  subsets: ["arabic"],
  weight: "400",
  variable: "--font-arabic",
  preload: false,
});
const devanagari = IBM_Plex_Sans_Devanagari({
  subsets: ["devanagari"],
  weight: "400",
  variable: "--font-devanagari",
  preload: false,
});
const malayalam = Noto_Sans_Malayalam({
  subsets: ["malayalam"],
  weight: "400",
  variable: "--font-malayalam",
  adjustFontFallback: false,
  preload: false,
});

export async function generateMetadata(): Promise<Metadata> {
  const area = (await headers()).get(AREA_HEADER);
  return {
    title: (await getTranslations("common"))("appName"),
    // Installing from the counter gives the counter. Customer pages add their
    // own link (CustomerManifest).
    manifest: area === "staff" ? "/staff.webmanifest" : undefined,
  };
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
