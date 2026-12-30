"use client";

import { useTranslations } from "next-intl";
import { useEffect } from "react";
import { Button } from "@/components/ui/button";

// Shown when a page can't load, for example when the database is unreachable.
export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const t = useTranslations("common");
  useEffect(() => console.error(error), [error]);
  return (
    <main className="mx-auto flex w-full max-w-md flex-col items-start gap-4 px-4 pt-12">
      <p className="text-xl font-bold">{t("loadFailed")}</p>
      <Button onClick={() => retry()}>{t("tryAgain")}</Button>
    </main>
  );
}
