// Mirrors private.normalize_phone in the database (which is the authority):
// '+971 50 123 4567', '00971501234567', '501234567' -> '0501234567'.
// Returns null when the input isn't a complete UAE number yet.
export function normalizeUaePhone(input: string): string | null {
  let d = input.replace(/\D/g, "").replace(/^00/, "");
  if (d.startsWith("971")) d = "0" + d.slice(3);
  else if (/^5\d{8}$/.test(d)) d = "0" + d;
  return /^0\d{8,9}$/.test(d) ? d : null;
}

// Mobiles (05X) have 10 digits, landlines 9: only look a caller up once a
// mobile number is complete, so typing 050 123 456… doesn't match a landline.
export function isCompleteForLookup(input: string): boolean {
  const n = normalizeUaePhone(input);
  return n !== null && (n.startsWith("05") ? n.length === 10 : n.length === 9);
}
