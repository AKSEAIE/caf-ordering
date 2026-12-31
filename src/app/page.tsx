import type { Metadata, Viewport } from "next";
import { getTranslations } from "next-intl/server";
import { CustomerManifest } from "@/components/home/customer-manifest";
import { HomeClient } from "@/components/home/home-client";
import { LanguageSelect } from "@/components/language-select";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("customer.home"))("title") };
}

export const viewport: Viewport = { themeColor: "#1d1b1a" };

// The customer's own cafeterias. Deliberately not a list of every cafeteria:
// each one's customers stay theirs.
export default async function Home() {
  const t = await getTranslations("customer.home");
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <CustomerManifest />
      <header className="flex items-start justify-between gap-3 bg-ink px-4 pt-4 pb-3 text-white">
        <h1 className="min-w-0 text-2xl">{t("title")}</h1>
        <LanguageSelect area="customer" />
      </header>
      <HomeClient />
    </div>
  );
}
