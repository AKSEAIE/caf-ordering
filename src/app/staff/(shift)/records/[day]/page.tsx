import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CloseDay } from "@/components/staff/close-day";
import { DayStateMark, DownloadLink, MoneyTotals, RecordsBar } from "@/components/staff/records-ui";
import { buttonClasses } from "@/components/ui/button";
import { formatDay, formatTime } from "@/lib/dates";
import { formatAed } from "@/lib/format";
import { localized } from "@/lib/menu";
import { loadDays, loadOrders } from "@/lib/orders/load-records";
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
      <RecordsBar title={formatDay(day, locale)} back={`/staff/records?month=${day.slice(0, 7)}`}>
        <DownloadLink from={day} to={day} />
      </RecordsBar>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 p-4">
        <section className="flex flex-wrap items-center gap-3">
          {state !== "closed" && <DayStateMark state={state} />}
          <p className="min-w-40 flex-1 text-lg">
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

        <div className="flex flex-col gap-2">
          <MoneyTotals delivered={record.delivered} cash={record.cash_aed} card={record.card_aed} />
          <p className="text-ink-soft">
            {t("breakdown", {
              link: record.link,
              phone: record.phone,
              rejected: record.rejected,
              cancelled: record.cancelled,
            })}
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b-2 border-ink">
                {(["number", "time", "customer", "items", "payment", "amount", "status"] as const).map((key) => (
                  <th key={key} className={`py-2 pe-4 font-semibold ${key === "amount" ? "text-end" : "text-start"}`}>
                    {t(`columns.${key}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {orders.map((o) => {
                const lost = o.status === "rejected" || o.status === "cancelled";
                return (
                  <tr key={o.short_number} className={`align-top ${lost ? "text-ink-soft" : ""}`}>
                    <td className="py-3 pe-4 text-lg font-bold tabular-nums">{o.short_number}</td>
                    <td className="py-3 pe-4 whitespace-nowrap">
                      {formatTime(o.created_at, locale)}
                      <span className="block text-sm text-ink-soft">{ts(`source.${o.source}`)}</span>
                    </td>
                    <td className="py-3 pe-4">
                      {o.customer_name && <span className="block font-semibold">{o.customer_name}</span>}
                      <span className="block">
                        <span className="text-ink-soft">{ts("order.buildingFlat")}:</span> {o.building_flat}
                      </span>
                      {o.area && (
                        <span className="block">
                          <span className="text-ink-soft">{ts("order.area")}:</span> {o.area}
                        </span>
                      )}
                      <span className="text-ink-soft">{ts("order.phoneNumber")}:</span>{" "}
                      <span dir="ltr" className="tabular-nums">
                        {o.customer_phone}
                      </span>
                    </td>
                    <td className="py-3 pe-4">
                      {o.order_items.map((item, i) => (
                        <span key={i} className="block">
                          {item.qty}× {localized(item.name, locale)}
                        </span>
                      ))}
                    </td>
                    <td className="py-3 pe-4 whitespace-nowrap">{tc(`payment.${o.payment}`)}</td>
                    <td className={`py-3 pe-4 text-end font-bold tabular-nums ${lost ? "line-through" : ""}`}>
                      {formatAed(o.total_aed, locale)}
                    </td>
                    <td className="py-3">{ts(`status.${o.status}`)}</td>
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
