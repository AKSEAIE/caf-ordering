"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLocale, useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import { placeOrder, type PlaceOrderError } from "@/app/[slug]/checkout/actions";
import { PaymentChoice } from "@/components/payment-choice";
import { Button, buttonClasses } from "@/components/ui/button";
import { cartTotal, pruneCart, toOrderItems } from "@/lib/cart";
import { formatAed } from "@/lib/format";
import { storageKeys, writeStored } from "@/lib/local-store";
import { localized, type MenuItem } from "@/lib/menu";
import { resolvePayment, type PaymentMethod } from "@/lib/orders/payment";
import MapPicker, { type LatLng } from "./map-picker";
import { QtyStepper } from "./qty-stepper";
import { useCart } from "./use-cart";

// Remembered on the phone for the next order (no accounts).
type SavedDetails = {
  name: string;
  phone: string;
  buildingFlat: string;
  pin: LatLng | null;
  payment?: PaymentMethod;
};

function loadDetails(slug: string): SavedDetails {
  try {
    const raw = localStorage.getItem(storageKeys.details(slug));
    if (raw) return JSON.parse(raw) as SavedDetails;
  } catch {
    // ignore
  }
  return { name: "", phone: "", buildingFlat: "", pin: null };
}

type LocateState = "idle" | "locating" | "failed";

export function CheckoutForm({
  slug,
  menu,
  acceptsCard,
}: {
  slug: string;
  menu: MenuItem[];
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
    writeStored(storageKeys.lastOrder(slug), result.token);
    clear();
    router.replace(`/${slug}/order/${result.token}`);
  }

  if (isEmpty && !pending) {
    return (
      <main className="flex flex-1 flex-col items-center justify-center gap-4 p-6">
        <p className="text-neutral-600">{t("empty")}</p>
        <Link href={`/${slug}`} className={buttonClasses("secondary")}>
          {t("backToMenu")}
        </Link>
      </main>
    );
  }

  const field =
    "w-full rounded-lg border border-neutral-300 px-3 py-2.5 text-base outline-none focus:ring-2 focus:ring-blue-500";

  return (
    <form onSubmit={submit} className="flex flex-1 flex-col gap-4 px-4 pt-4 pb-28">
      <h2 className="text-xl font-bold">{t("title")}</h2>

      <ul className="flex flex-col gap-2 rounded-xl border border-neutral-200 p-3">
        {Object.entries(lines).map(([id, qty]) => {
          const item = byId.get(id)!;
          const name = localized(item.name, locale);
          return (
            <li key={id} className="flex items-center gap-3">
              <div className="min-w-0 flex-1">
                <p className="font-medium">{name}</p>
                <p className="text-sm text-neutral-600">{formatAed(item.price_aed * qty, locale)}</p>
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
        <li className="flex justify-between border-t border-neutral-200 pt-2 font-bold">
          <span>{t("total")}</span>
          <span>{formatAed(total, locale)}</span>
        </li>
      </ul>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 text-sm font-medium text-neutral-700">{t("locationLabel")}</legend>
        <MapPicker value={details.pin} onChange={(pin) => update({ pin })} flyTarget={flyTarget} />
        <div className="flex items-center justify-between gap-2 text-sm">
          <span className="text-neutral-600">
            {locate === "failed" ? t("locationFailed") : t("locationHint")}
          </span>
          <Button variant="secondary" onClick={locateMe} disabled={locate === "locating"}>
            {locate === "locating" ? t("locating") : t("useMyLocation")}
          </Button>
        </div>
      </fieldset>

      <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
        {t("buildingFlat")}
        <input
          required
          maxLength={120}
          value={details.buildingFlat}
          onChange={(e) => update({ buildingFlat: e.target.value })}
          placeholder={t("buildingFlatPlaceholder")}
          autoComplete="address-line1"
          className={field}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
        {t("name")}
        <input
          required
          maxLength={80}
          value={details.name}
          onChange={(e) => update({ name: e.target.value })}
          autoComplete="name"
          className={field}
        />
      </label>

      <label className="flex flex-col gap-1 text-sm font-medium text-neutral-700">
        {t("phone")}
        <input
          required
          type="tel"
          inputMode="tel"
          dir="ltr"
          value={details.phone}
          onChange={(e) => update({ phone: e.target.value })}
          placeholder={t("phonePlaceholder")}
          autoComplete="tel"
          className={`${field} text-start`}
        />
      </label>

      <div className="flex flex-col gap-1">
        <PaymentChoice
          label={t("payment")}
          value={payment}
          onChange={(method) => update({ payment: method })}
          acceptsCard={acceptsCard}
        />
        {payment === "card" && <p className="text-sm text-neutral-600">{t("cardHint")}</p>}
      </div>

      {error && (
        <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">
          {t(`errors.${error}`)}
        </p>
      )}

      <div className="fixed inset-x-0 bottom-0 mx-auto w-full max-w-md bg-white/90 p-4">
        <Button type="submit" size="lg" className="w-full" disabled={pending}>
          {pending ? t("placing") : t("placeOrder", { total: formatAed(total, locale) })}
        </Button>
      </div>
    </form>
  );
}
