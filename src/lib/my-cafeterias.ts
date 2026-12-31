import type { Cart } from "@/lib/cart";
import { SLUG_RE } from "@/lib/admin/parse";

// What the home screen remembers on the phone (customers have no account):
// the cafeterias they opened, and their latest orders so they can repeat one.

export type SavedCafeteria = { slug: string; name: string };
export type PastOrder = { slug: string; token: string; cart: Cart };

export const MAX_CAFETERIAS = 30;
export const MAX_ORDERS = 10;

// Latest first. Opening one again moves it to the top, under its current name.
export function saveCafeteria(list: readonly SavedCafeteria[], added: SavedCafeteria): SavedCafeteria[] {
  return [added, ...list.filter((c) => c.slug !== added.slug)].slice(0, MAX_CAFETERIAS);
}

// Adds the ones that aren't there yet, after what is.
export function addMissing(list: readonly SavedCafeteria[], found: readonly SavedCafeteria[]): SavedCafeteria[] {
  const known = new Set(list.map((c) => c.slug));
  return [...list, ...found.filter((c) => !known.has(c.slug))].slice(0, MAX_CAFETERIAS);
}

// The "a,b,c" list of slugs an iPhone app is installed with. It arrives in a
// web address, so anything that isn't a slug is dropped.
export function parseSlugList(text: string | null): string[] {
  return [...new Set((text ?? "").split(",").filter((slug) => SLUG_RE.test(slug)))].slice(0, MAX_CAFETERIAS);
}

export function removeCafeteria(list: readonly SavedCafeteria[], slug: string): SavedCafeteria[] {
  return list.filter((c) => c.slug !== slug);
}

export function saveOrder(list: readonly PastOrder[], added: PastOrder): PastOrder[] {
  return [added, ...list.filter((o) => o.token !== added.token)].slice(0, MAX_ORDERS);
}

// The cafeteria in a scanned QR code or typed link: "https://site/al-noor",
// "site/al-noor" or just "al-noor". The site itself is ignored: posters may
// carry an older address, and only the slug is used, never the link.
export function slugFromCode(text: string): string | null {
  const path = text.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/[?#].*$/, "").replace(/\/+$/, "");
  const parts = path.split("/");
  if (parts.length > 2 || (parts.length === 1 && /^https?:/i.test(text.trim()))) return null;
  const slug = parts[parts.length - 1];
  return SLUG_RE.test(slug) ? slug : null;
}
