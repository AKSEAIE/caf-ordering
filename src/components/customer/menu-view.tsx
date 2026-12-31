"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { inputClass } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { Tag } from "@/components/ui/tag";
import { cartCount, cartTotal, pruneCart } from "@/lib/cart";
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
  // Only what can still be ordered, as at checkout.
  const lines = pruneCart(cart, new Set(menu.filter((m) => m.is_available).map((m) => m.id)));
  const count = cartCount(lines);

  // A new cafeteria that hasn't added anything yet.
  if (menu.length === 0) {
    return <main className="flex flex-1 flex-col px-4 pt-6 text-lg">{t("empty")}</main>;
  }

  return (
    <main className="flex flex-1 flex-col pb-24">
      <nav className="sticky top-0 z-10 flex gap-5 overflow-x-auto bg-awning px-4">
        {categories.map((c) => (
          <a
            key={c.key}
            href={`#cat-${encodeURIComponent(c.key)}`}
            onClick={() => setActiveCategory(c.key)}
            className={`flex min-h-12 shrink-0 items-center border-b-4 pt-1 ${
              activeCategory === c.key ? "border-ink" : "border-transparent"
            }`}
          >
            {c.label}
          </a>
        ))}
      </nav>

      <div className="flex flex-col gap-3 px-4 pt-4">
        {!isOpen && <Notice>{t("closedBanner")}</Notice>}
        {lastOrder && (
          <Link href={`/${slug}/order/${lastOrder}`} className="flex min-h-11 items-center gap-2 underline">
            <Icon name="scooter" />
            {t("trackOrder")}
          </Link>
        )}
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("search")}
          aria-label={t("search")}
          className={inputClass}
        />
        {categories.length === 0 && <p className="py-6 text-ink-soft">{t("noResults")}</p>}
      </div>

      {categories.map((c) => (
        <section key={c.key} id={`cat-${encodeURIComponent(c.key)}`} className="scroll-mt-12 px-4 pt-6">
          <h2 className="text-xl">{c.label}</h2>
          <ul className="divide-y divide-line">
            {c.items.map((item) => {
              const name = localized(item.name, locale);
              return (
                <li key={item.id} className="flex min-h-18 items-center gap-3 py-3">
                  <div className={`min-w-0 flex-1 ${item.is_available ? "" : "text-ink-soft"}`}>
                    <p className="text-lg">{name}</p>
                    <p className="tabular-nums">{formatAed(item.price_aed, locale)}</p>
                  </div>
                  {item.photo_url && <ItemPhoto url={item.photo_url} />}
                  {!item.is_available && <Tag tone="off">{t("soldOut")}</Tag>}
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
        <div className="fixed inset-x-0 bottom-0 z-10 mx-auto w-full max-w-md border-t border-line bg-white p-3">
          <Link
            href={`/${slug}/checkout`}
            className="flex min-h-14 items-center gap-3 rounded bg-ink px-4 text-lg text-white hover:bg-ink-hover"
          >
            <span>{t("viewCart")}</span>
            <span className="text-base">{t("cartSummary", { count })}</span>
            <span className="ms-auto tabular-nums">{formatAed(cartTotal(lines, prices), locale)}</span>
          </Link>
        </div>
      )}
    </main>
  );
}

function ItemPhoto({ url }: { url: string }) {
  // Admin-entered URLs from any host: a plain img avoids image-domain config.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src={url} alt="" width={72} height={72} loading="lazy" className="size-18 shrink-0 rounded object-cover" />;
}
