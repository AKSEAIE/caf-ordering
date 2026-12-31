"use client";

import { useTranslations } from "next-intl";
import { Button } from "@/components/ui/button";
import { install, useInstallWay } from "./install-prompt";

// Only shown where the phone can do it and hasn't yet.
export function InstallHint() {
  const t = useTranslations("customer.home");
  const way = useInstallWay();
  if (!way) return null;

  return (
    <section className="flex flex-col items-start gap-2 border-t border-line pt-4">
      <h2 className="text-lg">{t("installTitle")}</h2>
      {way === "ios" ? (
        <p>{t("installIos")}</p>
      ) : (
        <Button variant="secondary" onClick={install}>
          {t("install")}
        </Button>
      )}
    </section>
  );
}
