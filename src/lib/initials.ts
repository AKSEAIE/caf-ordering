// "Al Noor Cafeteria" -> "AN". Words most names share say nothing, so they
// are skipped unless there is nothing else.
const COMMON = new Set(["the", "cafeteria", "cafe", "restaurant", "كافتيريا", "كافيه", "مطعم"]);

export function initials(name: string): string {
  const words = name.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean);
  const telling = words.filter((w) => !COMMON.has(w.toLowerCase()));
  // The invisible separator stops two Arabic letters joining into a "word".
  return (telling.length > 0 ? telling : words)
    .slice(0, 2)
    .map((w) => [...w][0].toUpperCase())
    .join("\u200c");
}
