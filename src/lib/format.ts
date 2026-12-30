// "AED 12" / "AED 12.50" in English, "12 د.إ." in Arabic.
export function formatAed(amount: number, locale: string): string {
  return new Intl.NumberFormat(`${locale}-AE`, {
    style: "currency",
    currency: "AED",
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}
