import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { QrButtons, QrPoster, loadQr } from "@/components/manage/qr-poster";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { TopBar } from "@/components/ui/top-bar";
import { requireOwner } from "@/lib/manage/require-owner";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.manage"))("qr.title") };
}

export default async function OwnerQrPage() {
  const { cafeteria } = await requireOwner();
  const t = await getTranslations("staff.manage");
  const qr = await loadQr(cafeteria.slug);

  return (
    <>
      <TopBar title={<h1>{t("qr.title")}</h1>}>
        <Link href="/staff/menu" className={buttonClasses("bar")}>
          <Icon name="back" />
          {t("back")}
        </Link>
      </TopBar>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-6 pb-16">
        <div className="flex flex-wrap justify-center gap-3 print:hidden">
          <QrButtons slug={cafeteria.slug} svg={qr.svg} />
        </div>
        <QrPoster name={cafeteria.name} {...qr} />
      </main>
    </>
  );
}
