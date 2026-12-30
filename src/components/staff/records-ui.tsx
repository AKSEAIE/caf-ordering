import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import type { ReactNode } from "react";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Tag } from "@/components/ui/tag";
import { TopBar } from "@/components/ui/top-bar";
import { formatAed } from "@/lib/format";
import type { DayState } from "@/lib/orders/records";

// A closed day is the normal case, so only the others are marked.
export function DayStateMark({ state }: { state: DayState }) {
  const t = useTranslations("staff.records.state");
  if (state === "closed") return <span className="text-ink-soft">{t(state)}</span>;
  return <Tag tone="look">{t(state)}</Tag>;
}

export function RecordsBar({ title, back, children }: { title: string; back: string; children?: ReactNode }) {
  const t = useTranslations("staff.records");
  return (
    <TopBar title={<h1>{title}</h1>}>
      {children}
      <Link href={back} className={buttonClasses("bar")}>
        <Icon name="back" />
        {t("back")}
      </Link>
    </TopBar>
  );
}

// The sum at the foot of the paper page: the total first, then what it's made of.
export function MoneyTotals({ delivered, cash, card }: { delivered: number; cash: number; card: number }) {
  const t = useTranslations("staff.records");
  const tp = useTranslations("common.payment");
  const locale = useLocale();
  const parts = [
    { label: tp("cash"), value: formatAed(cash, locale) },
    { label: tp("card"), value: formatAed(card, locale) },
    { label: t("delivered"), value: String(delivered) },
  ];
  return (
    <dl className="flex flex-wrap items-end gap-x-8 gap-y-3">
      <div className="max-sm:basis-full">
        <dt>{t("total")}</dt>
        <dd className="text-3xl font-bold tabular-nums">{formatAed(cash + card, locale)}</dd>
      </div>
      {parts.map((part) => (
        <div key={part.label}>
          <dt className="text-ink-soft">{part.label}</dt>
          <dd className="text-xl font-semibold tabular-nums">{part.value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function DownloadLink({ from, to }: { from: string; to: string }) {
  const t = useTranslations("staff.records");
  return (
    <a href={`/staff/records/export?from=${from}&to=${to}`} download className={buttonClasses("bar")}>
      <Icon name="download" />
      {t("download")}
    </a>
  );
}
