import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CloseDay } from "@/components/staff/close-day";
import { DayStateBadge, DownloadLink, MoneyTotals, RecordsHeader } from "@/components/staff/records-ui";
import { buttonClasses } from "@/components/ui/button";
import { formatDay, formatTime } from "@/lib/dates";
import { formatAed } from "@/lib/format";
import { localized } from "@/lib/menu";
import { loadDays, loadOrders } from "@/lib/orders/load-records";
import { PAYMENT_ICON } from "@/lib/orders/payment";
import { dubaiDate } from "@/lib/orders/pilot-stats";
import { dayState, isDay } from "@/lib/orders/records";
import { getStaffContext } from "@/lib/staff";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.records"))("title") };
}

// One page of the record book: every order of the day, and closing it.
export default async function DayPage({ params }: PageProps<"/staff/records/[day]">) {
  const { day } = await params;
  if (!isDay(day)) notFound();
  const { cafeteria } = await getStaffContext();
  if (!cafeteria) redirect("/staff");

  const [[record], orders] = await Promise.all([loadDays(day, day), loadOrders(cafeteria.id, day, day)]);
  if (!record) notFound();

  const t = await getTranslations("staff.records");
  const ts = await getTranslations("staff");
  const tc = await getTranslations("common");
  const locale = await getLocale();
  const state = dayState(record);
  // Often closed after midnight: name the date when it isn't the same day.
  const closedDate = record.closed_at && dubaiDate(new Date(record.closed_at));
  const closedTime =
    record.closed_at && closedDate
      ? [closedDate !== day && formatDay(closedDate, locale), formatTime(record.closed_at, locale)]
          .filter(Boolean)
          .join(tc("listSeparator"))
      : "";

  return (
    <>
      <RecordsHeader title={formatDay(day, locale)} back={`/staff/records?month=${day.slice(0, 7)}`}>
        <DownloadLink from={day} to={day} />
      </RecordsHeader>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-4 p-4">
        <section className="flex flex-wrap items-center gap-3 rounded-xl bg-white p-4 shadow-sm">
          <DayStateBadge state={state} />
          <p className="min-w-40 flex-1">
            {state === "closed"
              ? t("closedAt", { time: closedTime })
              : t(`stateHint.${state}`, { count: state === "open" ? record.open : record.late_orders })}
          </p>
          {state === "open" && (
            <Link href="/staff" className={buttonClasses("primary", "lg")}>
              {t("goToBoard")}
            </Link>
          )}
          {(state === "ready" || state === "reopened") && <CloseDay day={day} again={state === "reopened"} />}
        </section>

        <MoneyTotals delivered={record.delivered} cash={record.cash_aed} card={record.card_aed} />
        <p className="text-sm text-neutral-600">
          {t("breakdown", {
            link: record.link,
            phone: record.phone,
            rejected: record.rejected,
            cancelled: record.cancelled,
          })}
        </p>

        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="border-b border-neutral-200 text-neutral-600">
              <tr>
                {(["number", "time", "customer", "items", "payment", "amount", "status"] as const).map((key) => (
                  <th key={key} className={`px-3 py-2 font-medium ${key === "amount" ? "text-end" : "text-start"}`}>
                    {t(`columns.${key}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((o) => {
                const lost = o.status === "rejected" || o.status === "cancelled";
                return (
                  <tr
                    key={o.short_number}
                    className={`border-b border-neutral-100 align-top last:border-0 ${lost ? "text-neutral-500" : ""}`}
                  >
                    <td className="px-3 py-2 font-bold tabular-nums">{o.short_number}</td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {formatTime(o.created_at, locale)}
                      <br />
                      <span className="text-neutral-500">{ts(`source.${o.source}`)}</span>
                    </td>
                    <td className="px-3 py-2">
                      {o.customer_name && <>{o.customer_name} · </>}
                      <span dir="ltr">{o.customer_phone}</span>
                      <br />
                      <span className="text-neutral-500">{o.building_flat}</span>
                    </td>
                    <td className="px-3 py-2">
                      {o.order_items
                        .map((i) => `${i.qty}× ${localized(i.name, locale)}`)
                        .join(tc("listSeparator"))}
                    </td>
                    <td className="px-3 py-2 whitespace-nowrap">
                      {PAYMENT_ICON[o.payment]} {tc(`payment.${o.payment}`)}
                    </td>
                    <td className={`px-3 py-2 text-end font-semibold tabular-nums ${lost ? "line-through" : ""}`}>
                      {formatAed(o.total_aed, locale)}
                    </td>
                    <td className="px-3 py-2">{ts(`status.${o.status}`)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </main>
    </>
  );
}
