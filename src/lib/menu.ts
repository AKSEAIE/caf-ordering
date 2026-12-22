// Per-language text, e.g. {"en": "Karak Chai", "ar": "شاي كرك"}. English is required.
export type LocalizedText = { en: string } & Record<string, string | undefined>;

export type MenuItem = {
  id: string;
  category: LocalizedText;
  name: LocalizedText;
  price_aed: number;
  photo_url: string | null;
  is_available: boolean;
};

export function localized(text: LocalizedText, locale: string): string {
  return text[locale]?.trim() || text.en;
}

export type MenuCategory = { key: string; label: string; items: MenuItem[] };

// Groups items by category, keeping the order items arrive in (sort_order).
export function groupByCategory(items: MenuItem[], locale: string): MenuCategory[] {
  const groups = new Map<string, MenuCategory>();
  for (const item of items) {
    const key = item.category.en;
    let group = groups.get(key);
    if (!group) {
      group = { key, label: localized(item.category, locale), items: [] };
      groups.set(key, group);
    }
    group.items.push(item);
  }
  return [...groups.values()];
}

// Case-insensitive match on the item's name in any language.
export function matchesSearch(item: MenuItem, query: string): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return Object.values(item.name).some((n) => n?.toLowerCase().includes(q));
}
