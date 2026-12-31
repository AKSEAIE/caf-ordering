import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { RememberCafeteria } from "@/components/customer/remember-cafeteria";
import { CustomerManifest } from "@/components/home/customer-manifest";
import { LanguageSelect } from "@/components/language-select";
import { getCafeteria } from "@/lib/cafeteria";

export async function generateMetadata({ params }: LayoutProps<"/[slug]">): Promise<Metadata> {
  const cafeteria = await getCafeteria((await params).slug);
  return cafeteria ? { title: cafeteria.name } : {};
}

// The phone's status bar continues the black sign (--color-ink).
export const viewport: Viewport = { themeColor: "#1d1b1a" };

// Shared phone-width frame, headed by the cafeteria's signboard.
export default async function CustomerLayout({ children, params }: LayoutProps<"/[slug]">) {
  const cafeteria = await getCafeteria((await params).slug);
  if (!cafeteria) notFound();
  const [t, th] = await Promise.all([getTranslations("customer.header"), getTranslations("customer.home")]);

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <CustomerManifest />
      <RememberCafeteria slug={cafeteria.slug} name={cafeteria.name} />
      <header className="flex flex-col gap-1 bg-ink px-4 pt-2 pb-3 text-white">
        <div className="flex items-center justify-between gap-3">
          <Link href="/" className="inline-flex min-h-11 items-center underline">
            {th("title")}
          </Link>
          <LanguageSelect area="customer" />
        </div>
        <div>
          <h1 className="text-2xl">
            <Link href={`/${cafeteria.slug}`}>{cafeteria.name}</Link>
          </h1>
          <p>
            {cafeteria.is_open
              ? t("open", {
                  min: cafeteria.delivery_minutes_min,
                  max: cafeteria.delivery_minutes_max,
                })
              : t("closed")}
          </p>
        </div>
      </header>
      {children}
    </div>
  );
}
