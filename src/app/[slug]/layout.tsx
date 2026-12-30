import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LanguageToggle } from "@/components/language-toggle";
import { getCafeteria } from "@/lib/cafeteria";

export async function generateMetadata({ params }: LayoutProps<"/[slug]">): Promise<Metadata> {
  const cafeteria = await getCafeteria((await params).slug);
  return cafeteria ? { title: cafeteria.name } : {};
}

// The phone's status bar continues the red sign (--color-sign).
export const viewport: Viewport = { themeColor: "#b0171f" };

// Shared phone-width frame, headed by the cafeteria's signboard.
export default async function CustomerLayout({ children, params }: LayoutProps<"/[slug]">) {
  const cafeteria = await getCafeteria((await params).slug);
  if (!cafeteria) notFound();
  const t = await getTranslations("customer.header");

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col">
      <header className="flex items-start justify-between gap-3 bg-sign px-4 pt-4 pb-3 text-white">
        <div className="min-w-0">
          <h1 className="text-2xl font-bold">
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
        <LanguageToggle area="customer" />
      </header>
      {children}
    </div>
  );
}
