import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { LanguageToggle } from "@/components/language-toggle";
import { getCafeteria } from "@/lib/cafeteria";

export async function generateMetadata({ params }: LayoutProps<"/[slug]">): Promise<Metadata> {
  const cafeteria = await getCafeteria((await params).slug);
  return cafeteria ? { title: cafeteria.name } : {};
}

// Shared phone-width frame and header for the customer pages.
export default async function CustomerLayout({ children, params }: LayoutProps<"/[slug]">) {
  const cafeteria = await getCafeteria((await params).slug);
  if (!cafeteria) notFound();
  const t = await getTranslations("customer.header");

  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-md flex-col bg-white">
      <header className="flex items-center justify-between gap-3 bg-neutral-100 px-4 py-3">
        <div className="min-w-0">
          <h1 className="truncate text-lg font-bold">{cafeteria.name}</h1>
          <p className="text-sm text-neutral-600">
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
