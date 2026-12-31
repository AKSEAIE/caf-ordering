// CSV that opens cleanly in Excel: a byte-order mark so Arabic, Malayalam,
// Hindi and Urdu show correctly, and Windows line endings.

function cell(value: string | number): string {
  if (typeof value === "number") return String(value);
  // Customers type names and addresses. A leading = + - @ would run as a
  // formula in Excel, so it is forced to plain text.
  const safe = /^[\s]*[=+\-@]/.test(value) ? `'${value}` : value;
  // Some countries' Excel splits on ; instead of a comma.
  return /[",;\t\r\n]/.test(safe) ? `"${safe.replaceAll('"', '""')}"` : safe;
}

export function toCsv(rows: (string | number)[][]): string {
  return "\uFEFF" + rows.map((r) => r.map(cell).join(",")).join("\r\n") + "\r\n";
}

// "0501234567" -> "050 123 4567", so Excel keeps the leading zero.
export function spacedPhone(phone: string): string {
  const head = phone.length === 10 ? 3 : 2;
  return `${phone.slice(0, head)} ${phone.slice(head, head + 3)} ${phone.slice(head + 3)}`;
}
