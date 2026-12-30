import { getTranslations } from "next-intl/server";
import { WINDOW_DAYS, linkShare, pilotSummary, totals, type DayCount } from "@/lib/orders/pilot-stats";

const percent = (share: number | null) => (share === null ? "–" : `${Math.round(share * 100)}%`);

// Days are dates without a time zone; format them as such.
const dayLabel = (date: string) =>
  new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(
    new Date(`${date}T00:00:00Z`),
  );

// Pilot metric: link vs phone orders per day, newest first (2 × WINDOW_DAYS).
export async function OrderStats({ days }: { days: DayCount[] }) {
  const t = await getTranslations("admin.stats");
  const summary = pilotSummary(days);
  const all = totals(days);

  return (
    <section className="flex flex-col gap-5">
      <h2 className="text-xl font-bold">{t("title")}</h2>

      <div className="flex flex-wrap items-end gap-x-10 gap-y-4">
        <div>
          <p>{t("shareNow", { days: WINDOW_DAYS })}</p>
          <p className="text-3xl font-bold tabular-nums">{percent(summary.current)}</p>
          <p className="text-ink-soft">{t("sharePrevious", { share: percent(summary.previous), days: WINDOW_DAYS })}</p>
        </div>
        <div className="min-w-64 flex-1">
          {summary.verdict ? (
            <>
              <p className="text-lg font-bold">{t(`verdict.${summary.verdict}.label`)}</p>
              <p>{t(`verdict.${summary.verdict}.body`)}</p>
            </>
          ) : (
            <p>{t("noOrders", { days: WINDOW_DAYS })}</p>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full tabular-nums">
          <thead>
            <tr className="border-b-2 border-ink">
              <th className="py-1.5 text-start font-semibold">{t("date")}</th>
              <th className="py-1.5 text-end font-semibold">{t("link")}</th>
              <th className="py-1.5 text-end font-semibold">{t("phone")}</th>
              <th className="py-1.5 text-end font-semibold">{t("total")}</th>
              <th className="py-1.5 text-end font-semibold">{t("share")}</th>
              <th className="py-1.5 text-end font-semibold">{t("rejected")}</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d, i) => (
              <tr
                key={d.date}
                className={`border-b border-line ${i === WINDOW_DAYS - 1 ? "border-b-2 border-b-line-strong" : ""} ${
                  d.link + d.phone + d.rejected === 0 ? "text-ink-soft" : ""
                }`}
              >
                <td className="py-1.5">{i === 0 ? t("today") : dayLabel(d.date)}</td>
                <td className="py-1.5 text-end">{d.link}</td>
                <td className="py-1.5 text-end">{d.phone}</td>
                <td className="py-1.5 text-end font-semibold">{d.link + d.phone}</td>
                <td className="py-1.5 text-end">{percent(linkShare([d]))}</td>
                <td className="py-1.5 text-end">{d.rejected || ""}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="font-bold">
            <tr className="border-t-2 border-ink">
              <td className="py-1.5">{t("allDays", { days: days.length })}</td>
              <td className="py-1.5 text-end">{all.link}</td>
              <td className="py-1.5 text-end">{all.phone}</td>
              <td className="py-1.5 text-end">{all.link + all.phone}</td>
              <td className="py-1.5 text-end">{percent(linkShare(days))}</td>
              <td className="py-1.5 text-end">{all.rejected || ""}</td>
            </tr>
          </tfoot>
        </table>
      </div>
      <p className="text-sm text-ink-soft">{t("footnote")}</p>
    </section>
  );
}
