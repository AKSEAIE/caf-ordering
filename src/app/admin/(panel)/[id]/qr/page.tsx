import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { QrButtons, QrPoster, loadQr } from "@/components/manage/qr-poster";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { requireAdmin } from "@/lib/admin/require-admin";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.manage"))("qr.title") };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export default async function QrPage({ params }: PageProps<"/admin/[id]/qr">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const db = await requireAdmin();
  const { data: cafeteria } = await db.from("cafeterias").select("id, name, slug").eq("id", id).maybeSingle();
  if (!cafeteria) notFound();

  const t = await getTranslations("admin");
  const { url, svg } = await loadQr(cafeteria.slug);
  const isLocal = /\/\/(localhost|127\.|\[::1\])/.test(url);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <Link href={`/admin/${cafeteria.id}`} className="inline-flex min-h-11 items-center gap-2 underline">
          <Icon name="back" />
          {cafeteria.name}
        </Link>
        <span className="ms-auto" />
        <QrButtons slug={cafeteria.slug} svg={svg} />
        {isLocal && (
          <Notice tone="look">{t("qr.localWarning", { url })}</Notice>
        )}
      </div>

      <QrPoster name={cafeteria.name} url={url} svg={svg} />
    </>
  );
}
