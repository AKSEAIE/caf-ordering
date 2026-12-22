import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import QRCode from "qrcode";
import { PrintButton } from "@/components/admin/print-button";
import { buttonClasses } from "@/components/ui/button";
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
        <Link href={`/admin/${cafeteria.id}`} className="text-sm text-blue-700 underline">
          ← {cafeteria.name}
        </Link>
        <span className="ms-auto" />
        <a
          href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
          download={`${cafeteria.slug}-qr.svg`}
          className={buttonClasses("secondary")}
        >
          {t("qr.download")}
        </a>
        <PrintButton label={t("qr.print")} />
        {isLocal && (
          <p className="basis-full rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-900">
            {t("qr.localWarning", { url })}
          </p>
        )}
      </div>

      <article className="mx-auto flex w-full max-w-md flex-col items-center gap-4 rounded-2xl bg-white p-8 text-center shadow-sm print:max-w-none print:shadow-none">
        <h1 className="text-3xl font-bold">{cafeteria.name}</h1>
        <p className="text-2xl font-semibold">
          {en.customer.poster.scan}
          <span className="mx-2 text-neutral-300">·</span>
          <span lang="ar" dir="rtl">
            {ar.customer.poster.scan}
          </span>
        </p>
        <div
          className="w-full max-w-80 [&>svg]:h-auto [&>svg]:w-full"
          role="img"
          aria-label={url}
          dangerouslySetInnerHTML={{ __html: svg }}
        />
        <p className="text-neutral-600">{en.customer.poster.hint}</p>
        <p className="text-neutral-600" lang="ar" dir="rtl">
          {ar.customer.poster.hint}
        </p>
        <p className="text-sm text-neutral-400" dir="ltr">
          {url.replace(/^https?:\/\//, "")}
        </p>
      </article>
    </>
  );
}
