import { getTranslations } from "next-intl/server";
import { WINDOW_DAYS, linkShare, pilotSummary, totals, type DayCount, type Verdict } from "@/lib/orders/pilot-stats";

const VERDICT_STYLE: Record<Verdict, string> = {
  rethink: "bg-red-100 text-red-800",
  weak: "bg-amber-100 text-amber-900",
  early: "bg-neutral-200 text-neutral-800",
  watch: "bg-blue-100 text-blue-800",
  build: "bg-green-100 text-green-800",
};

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
    <section className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
      <h2 className="text-lg font-bold">{t("title")}</h2>

      <div className="flex flex-wrap items-center gap-4 rounded-lg bg-neutral-50 p-3">
        <div>
          <p className="text-sm text-neutral-600">{t("shareNow", { days: WINDOW_DAYS })}</p>
          <p className="text-4xl font-bold tabular-nums">{percent(summary.current)}</p>
          <p className="text-sm text-neutral-500">{t("sharePrevious", { share: percent(summary.previous), days: WINDOW_DAYS })}</p>
        </div>
        <div className="min-w-0 flex-1">
          {summary.verdict ? (
            <>
              <span className={`rounded-full px-2.5 py-1 text-sm font-semibold ${VERDICT_STYLE[summary.verdict]}`}>
                {t(`verdict.${summary.verdict}.label`)}
              </span>
              <p className="mt-2 text-sm text-neutral-700">{t(`verdict.${summary.verdict}.body`)}</p>
            </>
          ) : (
            <p className="text-sm text-neutral-500">{t("noOrders", { days: WINDOW_DAYS })}</p>
          )}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-sm tabular-nums">
          <thead className="text-start text-neutral-600">
            <tr className="border-b border-neutral-200">
              <th className="py-1.5 text-start font-medium">{t("date")}</th>
              <th className="py-1.5 text-end font-medium">{t("link")}</th>
              <th className="py-1.5 text-end font-medium">{t("phone")}</th>
              <th className="py-1.5 text-end font-medium">{t("total")}</th>
              <th className="py-1.5 text-end font-medium">{t("share")}</th>
              <th className="py-1.5 text-end font-medium">{t("rejected")}</th>
            </tr>
          </thead>
          <tbody>
            {days.map((d, i) => (
              <tr
                key={d.date}
                className={`border-b border-neutral-100 ${i === WINDOW_DAYS - 1 ? "border-b-2 border-b-neutral-300" : ""} ${
                  d.link + d.phone + d.rejected === 0 ? "text-neutral-400" : ""
                }`}
              >
                <td className="py-1.5">{i === 0 ? t("today") : dayLabel(d.date)}</td>
                <td className="py-1.5 text-end">{d.link}</td>
                <td className="py-1.5 text-end">{d.phone}</td>
                <td className="py-1.5 text-end font-medium">{d.link + d.phone}</td>
                <td className="py-1.5 text-end">{percent(linkShare([d]))}</td>
                <td className="py-1.5 text-end">{d.rejected || ""}</td>
              </tr>
            ))}
          </tbody>
          <tfoot className="font-semibold">
            <tr>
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
      <p className="text-xs text-neutral-500">{t("footnote")}</p>
    </section>
  );
}
