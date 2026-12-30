import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { DayStateMark, DownloadLink, MoneyTotals, RecordsBar } from "@/components/staff/records-ui";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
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
      <RecordsBar title={t("title")} back="/staff">
        {days.length > 0 && <DownloadLink {...range} />}
      </RecordsBar>
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-6 p-4">
        <nav className="flex items-center justify-between gap-3">
          <MonthLink month={shiftMonth(month, -1)} label={t("previousMonth")} icon="back" />
          <h2 className="text-xl font-bold">{formatMonth(month, locale)}</h2>
          {month < thisMonth ? (
            <MonthLink month={shiftMonth(month, 1)} label={t("nextMonth")} icon="next" />
          ) : (
            <span className="w-14" />
          )}
        </nav>

        {days.length === 0 ? (
          <p className="text-lg">{t("emptyMonth")}</p>
        ) : (
          <>
            <MoneyTotals {...totals} />
            <ul className="divide-y divide-line border-y border-line">
              {days.map((day) => (
                <li key={day.order_date}>
                  <Link
                    href={`/staff/records/${day.order_date}`}
                    className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-wash"
                  >
                    <span className="text-lg font-semibold">{formatDay(day.order_date, locale)}</span>
                    <DayStateMark state={dayState(day)} />
                    <span className="ms-auto text-ink-soft">{t("orders", { count: day.delivered })}</span>
                    <span className="min-w-20 text-end text-lg font-bold tabular-nums">
                      {formatAed(day.cash_aed + day.card_aed, locale)}
                    </span>
                    <Icon name="next" />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </main>
    </>
  );
}

function MonthLink({ month, label, icon }: { month: string; label: string; icon: "back" | "next" }) {
  return (
    <Link href={`/staff/records?month=${month}`} aria-label={label} className={buttonClasses("secondary", "lg")}>
      <Icon name={icon} />
    </Link>
  );
}
