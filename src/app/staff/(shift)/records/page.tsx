import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { DayStateBadge, DownloadLink, MoneyTotals, RecordsHeader } from "@/components/staff/records-ui";
import { buttonClasses } from "@/components/ui/button";
import { formatDay, formatMonth } from "@/lib/dates";
import { formatAed } from "@/lib/format";
import { loadDays } from "@/lib/orders/load-records";
import { dubaiDate } from "@/lib/orders/pilot-stats";
import { dayState, isMonth, monthRange, shiftMonth, sumDays } from "@/lib/orders/records";
import { getStaffContext } from "@/lib/staff";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.records"))("title") };
}

// One month of the record book, newest day first.
export default async function RecordsPage({ searchParams }: PageProps<"/staff/records">) {
  const { cafeteria } = await getStaffContext();
  if (!cafeteria) redirect("/staff");

  const thisMonth = dubaiDate(new Date()).slice(0, 7);
  const asked = (await searchParams).month;
  const month = isMonth(asked) && asked <= thisMonth ? asked : thisMonth;
  const range = monthRange(month);
  const days = await loadDays(range.from, range.to);
  const totals = sumDays(days);
  const t = await getTranslations("staff.records");
  const locale = await getLocale();

  return (
    <>
      <RecordsHeader title={t("title")} back="/staff">
        {days.length > 0 && <DownloadLink {...range} />}
      </RecordsHeader>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-4 p-4">
        <nav className="flex items-center justify-between gap-3">
          <Link
            href={`/staff/records?month=${shiftMonth(month, -1)}`}
            aria-label={t("previousMonth")}
            className={buttonClasses("secondary", "lg")}
          >
            <span className="rtl:-scale-x-100" aria-hidden>
              ←
            </span>
          </Link>
          <h2 className="text-lg font-bold">{formatMonth(month, locale)}</h2>
          {month < thisMonth ? (
            <Link
              href={`/staff/records?month=${shiftMonth(month, 1)}`}
              aria-label={t("nextMonth")}
              className={buttonClasses("secondary", "lg")}
            >
              <span className="rtl:-scale-x-100" aria-hidden>
                →
              </span>
            </Link>
          ) : (
            <span className="w-14" />
          )}
        </nav>

        <MoneyTotals {...totals} />

        {days.length === 0 && <p className="text-center text-neutral-600">{t("emptyMonth")}</p>}
        <ul className="flex flex-col gap-2">
          {days.map((day) => (
            <li key={day.order_date}>
              <Link
                href={`/staff/records/${day.order_date}`}
                className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 rounded-xl bg-white px-4 py-3 shadow-sm hover:bg-neutral-50"
              >
                <span className="font-semibold">{formatDay(day.order_date, locale)}</span>
                <DayStateBadge state={dayState(day)} />
                <span className="ms-auto text-sm text-neutral-600">{t("orders", { count: day.delivered })}</span>
                <span className="text-lg font-bold tabular-nums">
                  {formatAed(day.cash_aed + day.card_aed, locale)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </main>
    </>
  );
}
