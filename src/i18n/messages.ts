type Messages = { [key: string]: string | Messages };

// Fills keys missing from a translation with the English text, so a
// half-translated language shows English instead of a raw message key.
export function withFallback(fallback: Messages, messages: Messages): Messages {
  const out: Messages = { ...fallback };
  for (const [key, value] of Object.entries(messages)) {
    const base = fallback[key];
    out[key] =
      typeof value === "object" && typeof base === "object" ? withFallback(base, value) : value;
  }
  return out;
}
