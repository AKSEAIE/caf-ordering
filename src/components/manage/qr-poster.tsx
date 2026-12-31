import { getTranslations } from "next-intl/server";
import QRCode from "qrcode";
import { PrintButton } from "./print-button";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { siteUrl } from "@/lib/site-url";
import ar from "@/messages/ar.json";
import en from "@/messages/en.json";
import hi from "@/messages/hi.json";
import ml from "@/messages/ml.json";

export async function loadQr(slug: string) {
  const url = `${await siteUrl()}/${slug}`;
  return { url, svg: await QRCode.toString(url, { type: "svg", margin: 2, errorCorrectionLevel: "M" }) };
}

export async function QrButtons({ slug, svg }: { slug: string; svg: string }) {
  const t = await getTranslations("staff.manage.qr");
  return (
    <>
      <a
        href={`data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`}
        download={`${slug}-qr.svg`}
        className={buttonClasses("secondary")}
      >
        <Icon name="download" />
        {t("download")}
      </a>
      <PrintButton label={t("print")} />
    </>
  );
}

// A printable A4 poster: QR to the customer menu, with text in every
// customer language (English and Arabic largest), whatever language the page is in.
// The same signboard customers see on their phone.
export function QrPoster({ name, url, svg }: { name: string; url: string; svg: string }) {
  return (
    <article dir="ltr" className="mx-auto flex w-full max-w-md flex-col border-2 border-ink text-center [print-color-adjust:exact] print:max-w-none">
      <h1 className="bg-ink px-6 py-8 text-3xl text-white">{name}</h1>
      <p className="flex justify-between gap-4 bg-awning px-6 py-3 text-xl">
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
        <p lang="hi" className="mt-3">
          {hi.customer.poster.scan}
        </p>
        <p lang="ml">{ml.customer.poster.scan}</p>
        <p className="mt-3" dir="ltr">
          {url.replace(/^https?:\/\//, "")}
        </p>
      </div>
    </article>
  );
}
