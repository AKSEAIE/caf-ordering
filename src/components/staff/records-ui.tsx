import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { buttonClasses } from "@/components/ui/button";
import { formatAed } from "@/lib/format";
import { PAYMENT_ICON } from "@/lib/orders/payment";
import type { DayState } from "@/lib/orders/records";

const STATE_STYLE: Record<DayState, string> = {
  open: "bg-red-100 text-red-800",
  ready: "bg-amber-100 text-amber-900",
  reopened: "bg-amber-100 text-amber-900",
  closed: "bg-green-100 text-green-800",
};

export function DayStateBadge({ state }: { state: DayState }) {
  const t = useTranslations("staff.records.state");
  return (
    <span className={`rounded-full px-2.5 py-0.5 text-sm font-semibold whitespace-nowrap ${STATE_STYLE[state]}`}>
      {t(state)}
    </span>
  );
}

export function RecordsHeader({ title, back, children }: { title: string; back: string; children?: ReactNode }) {
  const t = useTranslations("staff.records");
  return (
    <header className="order-first flex flex-wrap items-center gap-3 bg-neutral-100 px-4 py-3">
      <h1 className="text-xl font-bold">{title}</h1>
      <div className="ms-auto flex items-center gap-2">
        {children}
        <Link href={back} className={buttonClasses("secondary")}>
          {t("back")}
        </Link>
      </div>
    </header>
  );
}

// The numbers staff would write at the bottom of the page.
export function MoneyTotals({ delivered, cash, card }: { delivered: number; cash: number; card: number }) {
  const t = useTranslations("staff.records");
  const tp = useTranslations("common.payment");
  const locale = useLocale();
  const tiles = [
    { label: `${PAYMENT_ICON.cash} ${tp("cash")}`, value: formatAed(cash, locale) },
    { label: `${PAYMENT_ICON.card} ${tp("card")}`, value: formatAed(card, locale) },
    { label: t("total"), value: formatAed(cash + card, locale) },
    { label: t("delivered"), value: String(delivered) },
  ];
  return (
    <dl className="grid grid-cols-2 gap-3 md:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="rounded-xl bg-white p-3 shadow-sm">
          <dt className="text-sm text-neutral-600">{tile.label}</dt>
          <dd className="text-2xl font-bold tabular-nums">{tile.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DownloadLink({ from, to }: { from: string; to: string }) {
  const t = useTranslations("staff.records");
  return (
    <a href={`/staff/records/export?from=${from}&to=${to}`} download className={buttonClasses("secondary")}>
      ⬇ {t("download")}
    </a>
  );
}
