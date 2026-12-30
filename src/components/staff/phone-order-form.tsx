"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { createPhoneOrder, type PhoneOrderError } from "@/app/staff/(shift)/phone-order/actions";
import { QtyStepper } from "@/components/customer/qty-stepper";
import { PaymentChoice } from "@/components/payment-choice";
import { Button, buttonClasses } from "@/components/ui/button";
import { addOne, cartTotal, pruneCart, removeOne, toOrderItems, type Cart } from "@/lib/cart";
import { formatAed } from "@/lib/format";
import { localized, type LocalizedText, type MenuItem } from "@/lib/menu";
import type { PaymentMethod } from "@/lib/orders/payment";
import { isCompleteForLookup } from "@/lib/phone";
import { createClient } from "@/lib/supabase/client";

// Shape returned by the lookup_customer RPC.
type Regular = {
  name: string | null;
  building_flat: string | null;
  order_count: number;
  last_order_items: { menu_item_id: string | null; name: LocalizedText; qty: number }[];
};

type Lookup = { state: "idle" | "looking" | "new" } | { state: "found"; regular: Regular };

// Frame 2:511. Fast path for a returning caller: type the number, tap
// "Same as last order", tap Save.
export function PhoneOrderForm({ menu, acceptsCard }: { menu: MenuItem[]; acceptsCard: boolean }) {
  const t = useTranslations("staff.phoneOrder");
  const tc = useTranslations("common");
  const locale = useLocale();
  const [supabase] = useState(createClient);
  const [phone, setPhone] = useState("");
  const [buildingFlat, setBuildingFlat] = useState("");
  const [name, setName] = useState("");
  const [payment, setPayment] = useState<PaymentMethod>("cash");
  const [cart, setCart] = useState<Cart>({});
  const [lookup, setLookup] = useState<Lookup>({ state: "idle" });
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<PhoneOrderError | null>(null);
  const lookupId = useRef(0);

  const byId = useMemo(() => new Map(menu.map((m) => [m.id, m])), [menu]);
  const available = useMemo(
    () => new Set(menu.filter((m) => m.is_available).map((m) => m.id)),
    [menu],
  );
  const prices = useMemo(() => new Map(menu.map((m) => [m.id, m.price_aed])), [menu]);
  const total = cartTotal(cart, prices);

  async function onPhoneChange(value: string) {
    setPhone(value);
    const id = ++lookupId.current;
    if (!isCompleteForLookup(value)) return setLookup({ state: "idle" });

    setLookup({ state: "looking" });
    const { data } = await supabase.rpc("lookup_customer", { p_phone: value });
    if (id !== lookupId.current) return; // a newer keystroke won
    const regular = data as Regular | null;
    if (!regular) return setLookup({ state: "new" });

    setLookup({ state: "found", regular });
    if (regular.building_flat) setBuildingFlat((v) => v || regular.building_flat!);
    if (regular.name) setName((v) => v || regular.name!);
  }

  function repeatLast(regular: Regular) {
    const next: Record<string, number> = {};
    for (const line of regular.last_order_items) {
      if (line.menu_item_id) next[line.menu_item_id] = (next[line.menu_item_id] ?? 0) + line.qty;
    }
    setCart(pruneCart(next, available));
  }

  async function save() {
    setSaving(true);
    setError(null);
    // Redirects to the board on success.
    const result = await createPhoneOrder({ items: toOrderItems(cart), phone, buildingFlat, name, payment });
    if (!result) return; // redirected
    setSaving(false);
    setError(result.error);
  }

  const field =
    "w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-lg outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <>
      <header className="order-first flex items-center justify-between gap-3 bg-neutral-100 px-4 py-3">
        <h1 className="text-xl font-bold">{t("title")}</h1>
        <Link href="/staff" className={buttonClasses("secondary")}>
          {t("cancel")}
        </Link>
      </header>

      <div className="grid flex-1 gap-4 bg-white p-4 md:grid-cols-[1fr_20rem]">
        <section className="flex flex-col gap-3">
          <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
            {t("callerPhone")}
            <input
              autoFocus
              type="tel"
              inputMode="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => void onPhoneChange(e.target.value)}
              placeholder="05X XXX XXXX"
              className={`${field} text-start`}
            />
          </label>

          {lookup.state === "looking" && <p className="text-sm text-neutral-500">{t("looking")}</p>}
          {lookup.state === "found" && (
            <div className="flex flex-wrap items-center gap-3 rounded-lg bg-blue-50 px-3 py-2">
              <div className="min-w-0 flex-1 text-sm">
                <p className="font-semibold text-blue-700">
                  {t("regular", { count: lookup.regular.order_count })}
                </p>
                {lookup.regular.last_order_items.length > 0 && (
                  <p className="text-neutral-700">
                    {t("lastOrder", {
                      items: lookup.regular.last_order_items
                        .map((i) => `${i.qty}× ${localized(i.name, locale)}`)
                        .join(tc("listSeparator")),
                    })}
                  </p>
                )}
              </div>
              {lookup.regular.last_order_items.length > 0 && (
                <Button onClick={() => repeatLast(lookup.regular)}>↻ {t("repeatLast")}</Button>
              )}
            </div>
          )}
          {lookup.state === "new" && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">{t("newCaller")}</p>
          )}

          <div className="grid gap-3 sm:grid-cols-2">
            <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
              {t("buildingFlat")}
              <input
                value={buildingFlat}
                maxLength={120}
                onChange={(e) => setBuildingFlat(e.target.value)}
                className={field}
              />
            </label>
            <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
              {t("name")}
              <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} className={field} />
            </label>
          </div>

          <div className="flex flex-wrap gap-2">
            {menu.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={!item.is_available}
                onClick={() => setCart((c) => addOne(c, item.id))}
                className="flex min-h-16 min-w-28 flex-col items-center justify-center rounded-lg border border-neutral-300 bg-neutral-100 px-3 py-2 active:bg-neutral-200 disabled:opacity-40"
              >
                <span className="font-semibold">{localized(item.name, locale)}</span>
                <span className="text-xs text-neutral-500">
                  {item.is_available ? t("tapToAdd") : t("soldOut")}
                </span>
              </button>
            ))}
          </div>
        </section>

        <aside className="flex flex-col gap-3 rounded-xl bg-neutral-100 p-4">
          <h2 className="text-lg font-bold">{t("order")}</h2>
          {Object.keys(cart).length === 0 && <p className="text-sm text-neutral-500">{t("empty")}</p>}
          <ul className="flex flex-col gap-2">
            {Object.entries(cart).map(([id, qty]) => {
              const item = byId.get(id)!;
              const itemName = localized(item.name, locale);
              return (
                <li key={id} className="flex items-center gap-2">
                  <span className="min-w-0 flex-1">
                    {itemName}{" "}
                    <span className="text-sm text-neutral-500">{formatAed(item.price_aed * qty, locale)}</span>
                  </span>
                  <QtyStepper
                    qty={qty}
                    onAdd={() => setCart((c) => addOne(c, id))}
                    onRemove={() => setCart((c) => removeOne(c, id))}
                    addLabel={t("addOne", { name: itemName })}
                    removeLabel={t("removeOne", { name: itemName })}
                  />
                </li>
              );
            })}
          </ul>
          <PaymentChoice
            label={t("payment")}
            value={payment}
            onChange={setPayment}
            acceptsCard={acceptsCard}
          />
          <p className="font-bold">{t("total", { total: formatAed(total, locale) })}</p>

          {error && (
            <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
              {t(`errors.${error}`)}
            </p>
          )}
          <Button
            size="lg"
            className="mt-auto"
            disabled={saving || Object.keys(cart).length === 0 || !phone || !buildingFlat.trim()}
            onClick={save}
          >
            {saving ? t("saving") : t("save")}
          </Button>
        </aside>
      </div>
    </>
  );
}
