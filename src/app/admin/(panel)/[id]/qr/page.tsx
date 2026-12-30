import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import QRCode from "qrcode";
import { PrintButton } from "@/components/admin/print-button";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { requireAdmin } from "@/lib/admin/require-admin";
import { siteUrl } from "@/lib/site-url";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("admin"))("qr.title") };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// A printable A4 poster: QR to the customer menu, with English and Arabic
// text (the two customer languages), whatever the admin's own language.
export default async function QrPage({ params }: PageProps<"/admin/[id]/qr">) {
  const { id } = await params;
  if (!UUID.test(id)) notFound();
  const db = await requireAdmin();
  const { data: cafeteria } = await db.from("cafeterias").select("id, name, slug").eq("id", id).maybeSingle();
  if (!cafeteria) notFound();

  const t = await getTranslations("admin");
  const url = `${await siteUrl()}/${cafeteria.slug}`;
  const svg = await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M" });
  const isLocal = /\/\/(localhost|127\.|\[::1\])/.test(url);

  return (
    <>
      <div className="flex flex-wrap items-center gap-3 print:hidden">
        <Link href={`/admin/${cafeteria.id}`} className="inline-flex min-h-11 items-center gap-2 underline">
          <Icon name="back" />
          {cafeteria.name}
        </Link>
        <span className="ms-auto" />
        <a
          href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
          download={`${cafeteria.slug}-qr.svg`}
          className={buttonClasses("secondary")}
        >
          <Icon name="download" />
          {t("qr.download")}
        </a>
        <PrintButton label={t("qr.print")} />
        {isLocal && (
          <Notice tone="look">{t("qr.localWarning", { url })}</Notice>
        )}
      </div>

      {/* The same signboard customers see on their phone. */}
      <article className="mx-auto flex w-full max-w-md flex-col border-2 border-ink text-center [print-color-adjust:exact] print:max-w-none">
        <h1 className="bg-sign px-6 py-8 text-3xl font-bold text-white">{cafeteria.name}</h1>
        <p className="flex justify-between gap-4 bg-awning px-6 py-3 text-xl font-bold">
          <span>{en.customer.poster.scan}</span>
          <span lang="ar" dir="rtl">
            {ar.customer.poster.scan}
          </span>
        </p>
        <div
          className="mx-auto w-full max-w-80 py-6 print:max-w-md [&>svg]:h-auto [&>svg]:w-full"
          role="img"
          aria-label={url}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <div className="px-6 pb-6 text-lg">
          <p>{en.customer.poster.hint}</p>
          <p lang="ar" dir="rtl">
            {ar.customer.poster.hint}
          </p>
          <p className="mt-3 font-semibold" dir="ltr">
            {url.replace(/^https?:\/\//, "")}
          </p>
        </div>
      </article>
    </>
  );
}
