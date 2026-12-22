"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { cartCount, cartTotal } from "@/lib/cart";
import { formatAed } from "@/lib/format";
import { storageKeys, useStored } from "@/lib/local-store";
import { groupByCategory, localized, matchesSearch, type MenuItem } from "@/lib/menu";
import { QtyStepper } from "./qty-stepper";
import { useCart } from "./use-cart";

export function MenuView({
  slug,
  isOpen,
  menu,
}: {
  slug: string;
  isOpen: boolean;
  menu: MenuItem[];
}) {
  const t = useTranslations("customer.menu");
  const tc = useTranslations("customer.checkout");
  const locale = useLocale();
  const { cart, add, remove } = useCart(slug);
  const lastOrder = useStored<string | null>(storageKeys.lastOrder(slug), null);
  const [query, setQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  const prices = useMemo(() => new Map(menu.map((m) => [m.id, m.price_aed])), [menu]);
  const categories = useMemo(
    () =>
      groupByCategory(
        menu.filter((m) => matchesSearch(m, query)),
        locale,
      ),
    [menu, query, locale],
  );
  const count = cartCount(cart);

  return (
    <main className="flex flex-1 flex-col gap-3 px-4 pt-4 pb-28">
      {!isOpen && (
        <p className="rounded-lg bg-amber-100 px-3 py-2 text-sm text-amber-900">{t("closedBanner")}</p>
      )}
      {lastOrder && (
        <Link
          href={`/${slug}/order/${lastOrder}`}
          className="rounded-lg bg-blue-50 px-3 py-2 text-sm font-medium text-blue-700"
        >
          {t("trackOrder")}
        </Link>
      )}

      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t("search")}
        aria-label={t("search")}
        className="rounded-lg bg-neutral-100 px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-blue-500"
      />

      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1">
        {categories.map((c) => (
          <a
            key={c.key}
            href={`#cat-${encodeURIComponent(c.key)}`}
            onClick={() => setActiveCategory(c.key)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-sm ${
              activeCategory === c.key ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-800"
            }`}
          >
            {c.label}
          </a>
        ))}
      </nav>

      {categories.length === 0 && <p className="py-8 text-center text-neutral-500">{t("noResults")}</p>}

      {categories.map((c) => (
        <section key={c.key} id={`cat-${encodeURIComponent(c.key)}`} className="scroll-mt-4">
          <h2 className="mb-2 text-sm font-semibold text-neutral-500">{c.label}</h2>
          <ul className="flex flex-col gap-2">
            {c.items.map((item) => {
              const name = localized(item.name, locale);
              return (
                <li
                  key={item.id}
                  className={`flex items-center gap-3 rounded-xl border border-neutral-200 p-3 ${
                    item.is_available ? "" : "opacity-50"
                  }`}
                >
                  <ItemImage url={item.photo_url} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{name}</p>
                    <p className="text-sm text-neutral-600">
                      {item.is_available ? formatAed(item.price_aed, locale) : t("soldOut")}
                    </p>
                  </div>
                  {item.is_available && isOpen && (
                    <QtyStepper
                      qty={cart[item.id] ?? 0}
                      onAdd={() => add(item.id)}
                      onRemove={() => remove(item.id)}
                      addLabel={t("add", { name })}
                      removeLabel={tc("decrease", { name })}
                    />
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}

      {count > 0 && isOpen && (
        <div className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-md p-4">
          <Link
            href={`/${slug}/checkout`}
            className="flex min-h-14 items-center justify-between rounded-xl bg-blue-600 px-4 text-lg font-semibold text-white shadow-lg"
          >
            <span>{t("cartSummary", { count, total: formatAed(cartTotal(cart, prices), locale) })}</span>
            <span>
              {t("viewCart")} <span className="inline-block rtl:rotate-180">→</span>
            </span>
          </Link>
        </div>
      )}
    </main>
  );
}

function ItemImage({ url }: { url: string | null }) {
  if (!url) return <div className="size-14 shrink-0 rounded-lg bg-neutral-200" aria-hidden />;
  // Admin-entered URLs from any host: a plain img avoids image-domain config.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" className="size-14 shrink-0 rounded-lg object-cover" />;
}
