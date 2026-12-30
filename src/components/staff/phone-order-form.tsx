"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useRef, useState } from "react";
import { createPhoneOrder, type PhoneOrderError } from "@/app/staff/(shift)/phone-order/actions";
import { QtyStepper } from "@/components/customer/qty-stepper";
import { PaymentChoice } from "@/components/payment-choice";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { TopBar } from "@/components/ui/top-bar";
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
  area: string | null;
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
  const [area, setArea] = useState("");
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
    if (regular.area) setArea((v) => v || regular.area!);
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
    const result = await createPhoneOrder({ items: toOrderItems(cart), phone, buildingFlat, area, name, payment });
    if (!result) return; // redirected
    setSaving(false);
    setError(result.error);
  }

  return (
    <>
      <TopBar title={<h1>{t("title")}</h1>}>
        <Link href="/staff" className={buttonClasses("bar")}>
          {t("cancel")}
        </Link>
      </TopBar>

      <main className="grid flex-1 md:grid-cols-[1fr_22rem]">
        <section className="flex flex-col gap-4 p-4">
          <Field label={t("callerPhone")}>
            <input
              autoFocus
              type="tel"
              inputMode="tel"
              dir="ltr"
              value={phone}
              onChange={(e) => void onPhoneChange(e.target.value)}
              placeholder="05X XXX XXXX"
              className={`${inputClass} rtl:text-right`}
            />
          </Field>

          {lookup.state === "looking" && <p className="text-ink-soft">{t("looking")}</p>}
          {lookup.state === "found" && (
            <div className="flex flex-wrap items-center gap-3 rounded bg-wash p-3">
              <div className="min-w-0 flex-1">
                <p className="font-bold">{t("regular", { count: lookup.regular.order_count })}</p>
                {lookup.regular.last_order_items.length > 0 && (
                  <p>
                    {t("lastOrder", {
                      items: lookup.regular.last_order_items
                        .map((i) => `${i.qty}× ${localized(i.name, locale)}`)
                        .join(tc("listSeparator")),
                    })}
                  </p>
                )}
              </div>
              {lookup.regular.last_order_items.length > 0 && (
                <Button variant="secondary" size="lg" onClick={() => repeatLast(lookup.regular)}>
                  <Icon name="repeat" />
                  {t("repeatLast")}
                </Button>
              )}
            </div>
          )}
          {lookup.state === "new" && <Notice tone="look">{t("newCaller")}</Notice>}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field label={t("buildingFlat")}>
              <input
                value={buildingFlat}
                maxLength={120}
                onChange={(e) => setBuildingFlat(e.target.value)}
                className={inputClass}
              />
            </Field>
            <Field label={t("area")}>
              <input value={area} maxLength={120} onChange={(e) => setArea(e.target.value)} className={inputClass} />
            </Field>
            <Field label={t("name")}>
              <input value={name} maxLength={80} onChange={(e) => setName(e.target.value)} className={inputClass} />
            </Field>
          </div>

          <div className="grid grid-cols-[repeat(auto-fill,minmax(9rem,1fr))] gap-2">
            {menu.map((item) => (
              <button
                key={item.id}
                type="button"
                disabled={!item.is_available}
                onClick={() => setCart((c) => addOne(c, item.id))}
                className="flex min-h-18 flex-col items-start justify-between rounded border border-line-strong px-3 py-2 text-start hover:bg-wash active:bg-line disabled:border-line disabled:text-ink-soft"
              >
                <span className="text-lg leading-tight font-semibold">{localized(item.name, locale)}</span>
                <span className="text-sm tabular-nums">
                  {item.is_available ? formatAed(item.price_aed, locale) : t("soldOut")}
                </span>
              </button>
            ))}
          </div>
        </section>

        <aside className="flex flex-col gap-4 border-line p-4 max-md:border-t md:border-s">
          <h2 className="text-lg font-bold">{t("order")}</h2>
          {Object.keys(cart).length === 0 && <p className="text-ink-soft">{t("empty")}</p>}
          <ul className="divide-y divide-line">
            {Object.entries(cart).map(([id, qty]) => {
              const item = byId.get(id)!;
              const itemName = localized(item.name, locale);
              return (
                <li key={id} className="flex items-center gap-2 py-2">
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold">{itemName}</span>
                    <span className="tabular-nums">{formatAed(item.price_aed * qty, locale)}</span>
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
          <p className="flex justify-between border-t-2 border-ink pt-3 text-lg font-bold">
            <span>{t("total")}</span>
            <span className="tabular-nums">{formatAed(total, locale)}</span>
          </p>

          {error && <Notice tone="error">{t(`errors.${error}`)}</Notice>}
          <Button
            size="lg"
            disabled={saving || Object.keys(cart).length === 0 || !phone || !buildingFlat.trim()}
            onClick={save}
          >
            {saving ? t("saving") : t("save")}
          </Button>
        </aside>
      </main>
    </>
  );
}
