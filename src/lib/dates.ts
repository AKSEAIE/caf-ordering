// Dates for people to read, with Western digits in every language.
const tag = (locale: string) => `${locale}-u-nu-latn-ca-gregory`;

// A YYYY-MM-DD day or YYYY-MM month: no time zone involved.
export function formatDay(day: string, locale: string): string {
  return new Intl.DateTimeFormat(tag(locale), {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC",
  }).format(new Date(`${day}T00:00:00Z`));
}

export function formatMonth(month: string, locale: string): string {
  return new Intl.DateTimeFormat(tag(locale), { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
}

export function formatTime(timestamp: string, locale: string): string {
  return new Intl.DateTimeFormat(tag(locale), { hour: "numeric", minute: "2-digit", timeZone: "Asia/Dubai" }).format(
    new Date(timestamp),
  );
}
