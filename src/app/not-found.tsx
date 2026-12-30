import { getTranslations } from "next-intl/server";

export default async function NotFound() {
  const t = await getTranslations("common");
  return (
    <main className="mx-auto w-full max-w-md px-4 pt-12">
      <p className="text-xl font-bold">{t("notFound")}</p>
    </main>
  );
}
