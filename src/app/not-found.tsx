import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("common");
  return (
    <main className="flex min-h-dvh items-center justify-center p-6 text-center">
      <p className="max-w-sm text-lg text-neutral-700">{t("notFound")}</p>
    </main>
  );
}
