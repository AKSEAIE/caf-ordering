// The pilot's one question: what share of orders come in through the link
// rather than a phone call, and is it growing? Thresholds are from the idea
// summary: under 5% rethink, 5–15% weak, over 15% and rising build.

export type DayCount = { date: string; link: number; phone: number; rejected: number };

export const WINDOW_DAYS = 7;

// Today's date in Dubai as YYYY-MM-DD (orders.order_date uses the same).
export function dubaiDate(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dubai" }).format(now);
}

function minusDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

// One row per day, newest first, with zeros for days without orders.
export function fillDays(
  rows: { order_date: string; link: number; phone: number; rejected: number }[],
  today: string,
  days: number,
): DayCount[] {
  const byDate = new Map(rows.map((r) => [r.order_date.slice(0, 10), r]));
  return Array.from({ length: days }, (_, i) => {
    const date = minusDays(today, i);
    const r = byDate.get(date);
    return { date, link: r?.link ?? 0, phone: r?.phone ?? 0, rejected: r?.rejected ?? 0 };
  });
}

export function totals(days: DayCount[]) {
  return days.reduce(
    (t, d) => ({ link: t.link + d.link, phone: t.phone + d.phone, rejected: t.rejected + d.rejected }),
    { link: 0, phone: 0, rejected: 0 },
  );
}

// Link orders as a fraction of accepted-or-pending orders; null with no orders.
export function linkShare(days: DayCount[]): number | null {
  const { link, phone } = totals(days);
  return link + phone === 0 ? null : link / (link + phone);
}

export type Verdict = "rethink" | "weak" | "early" | "watch" | "build";

// `previous` is the share for the window before, to tell "rising".
export function verdict(share: number | null, previous: number | null): Verdict | null {
  if (share === null) return null;
  if (share < 0.05) return "rethink";
  if (share <= 0.15) return "weak";
  if (previous === null) return "early"; // nothing to compare with yet
  return share > previous ? "build" : "watch";
}

// This week vs last week, from days newest first (needs 2 × WINDOW_DAYS).
export function pilotSummary(days: DayCount[]) {
  const current = linkShare(days.slice(0, WINDOW_DAYS));
  const previous = linkShare(days.slice(WINDOW_DAYS, WINDOW_DAYS * 2));
  return { current, previous, verdict: verdict(current, previous) };
}
