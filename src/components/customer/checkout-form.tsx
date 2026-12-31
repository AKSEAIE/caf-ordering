"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { placeOrder, type PlaceOrderError } from "@/app/[slug]/checkout/actions";
import { PaymentChoice } from "@/components/payment-choice";
import { Button, buttonClasses } from "@/components/ui/button";
import { Field, inputClass, labelClass } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { cartTotal, pruneCart, toOrderItems } from "@/lib/cart";
import { formatAed } from "@/lib/format";
import { NO_ORDERS, readStored, storageKeys, writeStored } from "@/lib/local-store";
import { localized, type MenuItem } from "@/lib/menu";
import { saveOrder } from "@/lib/my-cafeterias";
import { resolvePayment, type PaymentMethod } from "@/lib/orders/payment";
import MapPicker, { type LatLng } from "./map-picker";
import { QtyStepper } from "./qty-stepper";
import { useCart } from "./use-cart";

// Remembered on the phone for the next order (no accounts).
type SavedDetails = {
  name: string;
  phone: string;
  buildingFlat: string;
  area: string;
  pin: LatLng | null;
  payment?: PaymentMethod;
};

function loadDetails(slug: string): SavedDetails {
  const empty: SavedDetails = { name: "", phone: "", buildingFlat: "", area: "", pin: null };
  try {
    const raw = localStorage.getItem(storageKeys.details(slug)) ?? localStorage.getItem(storageKeys.latestDetails);
    // Details saved by an older version may miss a field.
    if (raw) return { ...empty, ...(JSON.parse(raw) as Partial<SavedDetails>) };
  } catch {
    // ignore
  }
  return empty;
}

type LocateState = "idle" | "locating" | "failed";

export function CheckoutForm({
  slug,
  menu,
  acceptsCard,
  isOpen,
}: {
  slug: string;
  menu: MenuItem[];
  isOpen: boolean;
  acceptsCard: boolean;
}) {
  const t = useTranslations("customer.checkout");
  const locale = useLocale();
  const router = useRouter();
  const { cart, add, remove, clear } = useCart(slug);

  // Client-only component, so localStorage is safe to read here.
  const [details, setDetails] = useState<SavedDetails>(() => loadDetails(slug));
  const [flyTarget, setFlyTarget] = useState<LatLng | null>(null);
  const [locate, setLocate] = useState<LocateState>("idle");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<PlaceOrderError | null>(null);

  const byId = useMemo(() => new Map(menu.map((m) => [m.id, m])), [menu]);
  const available = useMemo(
    () => new Set(menu.filter((m) => m.is_available).map((m) => m.id)),
    [menu],
  );
  const prices = useMemo(() => new Map(menu.map((m) => [m.id, m.price_aed])), [menu]);
  const lines = pruneCart(cart, available);
  const total = cartTotal(lines, prices);
  const payment = resolvePayment(details.payment, acceptsCard);
  // Mostly after "order again": something from last time is sold out today.
  const leftOut = Object.keys(lines).length < Object.keys(cart).length;
  const isEmpty = Object.keys(lines).length === 0;

  const update = (patch: Partial<SavedDetails>) => setDetails((d) => ({ ...d, ...patch }));

  function locateMe() {
    if (!navigator.geolocation) return setLocate("failed");
    setLocate("locating");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const p = { lat: pos.coords.latitude, lng: pos.coords.longitude };
        update({ pin: p });
        setFlyTarget(p);
        setLocate("idle");
      },
      () => setLocate("failed"),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setPending(true);
    setError(null);
    const result = await placeOrder({
      slug,
      items: toOrderItems(lines),
      name: details.name,
      phone: details.phone,
      buildingFlat: details.buildingFlat,
      area: details.area,
      lat: details.pin?.lat ?? null,
      lng: details.pin?.lng ?? null,
      payment,
    });

    if (!result.ok) {
      setPending(false);
      setError(result.error);
      // The menu or card setting may have changed since the page loaded.
      if (result.error === "invalid_items" || result.error === "card_unavailable") router.refresh();
      return;
    }
    writeStored(storageKeys.details(slug), details);
    writeStored(storageKeys.latestDetails, details);
    writeStored(storageKeys.lastOrder(slug), result.token);
    writeStored(
      storageKeys.orders,
      saveOrder(readStored(storageKeys.orders, NO_ORDERS), { slug, token: result.token, cart: lines }),
    );
    clear();
    router.replace(`/${slug}/order/${result.token}`);
  }

  if (isEmpty && !pending) {
    return (
      <main className="flex flex-1 flex-col items-start gap-4 px-4 pt-6">
        <h2 className="text-xl">{t("title")}</h2>
        <p>{leftOut ? t("allLeftOut") : t("empty")}</p>
        <Link href={`/${slug}`} className={buttonClasses()}>
          {t("backToMenu")}
        </Link>
      </main>
    );
  }

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-5 px-4 pt-3 pb-28">
      <div>
        <Link href={`/${slug}`} className="inline-flex min-h-11 items-center gap-2 underline">
          <Icon name="back" />
          {t("backToMenu")}
        </Link>
        <h2 className="text-xl">{t("title")}</h2>
        {!isOpen && <Notice>{t("errors.cafeteria_closed")}</Notice>}
        {leftOut && <Notice tone="look">{t("leftOut")}</Notice>}
        <ul className="divide-y divide-line">
          {Object.entries(lines).map(([id, qty]) => {
            const item = byId.get(id)!;
            const name = localized(item.name, locale);
            return (
              <li key={id} className="flex items-center gap-3 py-3">
                <div className="min-w-0 flex-1">
                  <p className="text-lg">{name}</p>
                  <p className="tabular-nums">{formatAed(item.price_aed * qty, locale)}</p>
                </div>
                <QtyStepper
                  qty={qty}
                  onAdd={() => add(id)}
                  onRemove={() => remove(id)}
                  addLabel={t("increase", { name })}
                  removeLabel={t("decrease", { name })}
                />
              </li>
            );
          })}
        </ul>
        <p className="flex justify-between border-t-2 border-ink pt-3 text-lg">
          <span>{t("total")}</span>
          <span className="tabular-nums">{formatAed(total, locale)}</span>
        </p>
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className={`mb-1 ${labelClass}`}>{t("locationLabel")}</legend>
        <MapPicker value={details.pin} onChange={(pin) => update({ pin })} flyTarget={flyTarget} />
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-ink-soft">
            {locate === "failed" ? t("locationFailed") : t("locationHint")}
          </span>
          <Button variant="secondary" className="shrink-0" onClick={locateMe} disabled={locate === "locating"}>
            <Icon name="pin" />
            {locate === "locating" ? t("locating") : t("useMyLocation")}
          </Button>
        </div>
      </fieldset>

      <Field label={t("buildingFlat")}>
        <input
          required
          maxLength={120}
          value={details.buildingFlat}
          onChange={(e) => update({ buildingFlat: e.target.value })}
          placeholder={t("buildingFlatPlaceholder")}
          autoComplete="address-line1"
          className={inputClass}
        />
      </Field>

      <Field label={t("area")}>
        <input
          required
          maxLength={120}
          value={details.area}
          onChange={(e) => update({ area: e.target.value })}
          placeholder={t("areaPlaceholder")}
          autoComplete="address-line2"
          className={inputClass}
        />
      </Field>

      <Field label={t("name")}>
        <input
          required
          maxLength={80}
          value={details.name}
          onChange={(e) => update({ name: e.target.value })}
          autoComplete="name"
          className={inputClass}
        />
      </Field>

      <Field label={t("phone")}>
        <input
          required
          type="tel"
          inputMode="tel"
          dir="ltr"
          value={details.phone}
          onChange={(e) => update({ phone: e.target.value })}
          placeholder={t("phonePlaceholder")}
          autoComplete="tel"
          className={`${inputClass} rtl:text-right`}
        />
      </Field>

      <div className="flex flex-col gap-2">
        <PaymentChoice
          label={t("payment")}
          value={payment}
          onChange={(method) => update({ payment: method })}
          acceptsCard={acceptsCard}
        />
        {payment === "card" && <p>{t("cardHint")}</p>}
      </div>

      {error && <Notice tone="error">{t(`errors.${error}`)}</Notice>}

      <div className="fixed inset-x-0 bottom-0 z-[1000] mx-auto w-full max-w-md border-t border-line bg-white p-3">
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? (
            t("placing")
          ) : (
            <>
              {t("placeOrder")}
              <span className="ms-auto tabular-nums">{formatAed(total, locale)}</span>
            </>
          )}
        </Button>
      </div>
    </form>
  );
}
