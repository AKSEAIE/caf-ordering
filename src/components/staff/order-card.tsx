"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { formatAed } from "@/lib/format";
import { localized } from "@/lib/menu";
import { elapsedMinutes, mapsUrl, needsAttention, type BoardOrder } from "@/lib/orders/board";
import { PAYMENT_ICON } from "@/lib/orders/payment";
import type { OrderStatus } from "@/lib/orders/status";

// Big icon over the label, so long labels (Hindi, Malayalam) wrap as a
// whole and staff who go by the icon still see it first.
const STACKED = "flex-col gap-1 py-2 text-center leading-tight";

export function OrderCard({
  order,
  now,
  onStatus,
}: {
  order: BoardOrder;
  now: number;
  onStatus: (status: OrderStatus) => Promise<boolean>;
}) {
  const t = useTranslations("staff.order");
  const ts = useTranslations("staff.source");
  const tp = useTranslations("common.payment");
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const [confirmCancel, setConfirmCancel] = useState(false);
  const [confirmReject, setConfirmReject] = useState(false);
  const minutes = elapsedMinutes(order.created_at, now);
  const isNew = order.status === "new";

  async function move(status: OrderStatus) {
    setBusy(true);
    setFailed(false);
    const ok = await onStatus(status);
    setBusy(false);
    setFailed(!ok);
  }

  return (
    <article
      className={`flex flex-col gap-1.5 rounded-xl bg-white p-3 shadow-sm ${
        needsAttention(order) ? "border-2 border-red-500" : "border border-neutral-200"
      }`}
    >
      <header className="flex items-center gap-2">
        <span className="text-xl font-bold tabular-nums">{t("number", { number: order.short_number })}</span>
        <span
          className={`rounded-full px-2.5 py-0.5 text-sm ${
            order.source === "link" ? "bg-blue-100 text-blue-700" : "bg-neutral-200 text-neutral-700"
          }`}
        >
          {ts(order.source)}
        </span>
        <span className="ms-auto text-sm text-neutral-500">
          {minutes === 0 ? t("justNow") : t("minutes", { count: minutes })}
        </span>
      </header>

      <ul className="text-base">
        {order.order_items.map((item, i) => (
          <li key={i}>
            <span className="font-semibold tabular-nums">{item.qty}×</span> {localized(item.name, locale)}
          </li>
        ))}
      </ul>

      <p className="text-sm text-neutral-600">
        {order.building_flat}
        {order.lat !== null && order.lng !== null && (
          <>
            {" · "}
            <a href={mapsUrl(order.lat, order.lng)} target="_blank" rel="noreferrer" className="text-blue-700 underline">
              {t("pin")}
            </a>
          </>
        )}
      </p>
      <p className="text-sm text-neutral-600" dir="ltr">
        <a href={`tel:${order.customer_phone}`} className="underline">
          {order.customer_phone}
        </a>
        {order.customer_name ? ` · ${order.customer_name}` : ""}
      </p>
      <p
        className={`font-semibold ${
          order.payment === "card" ? "self-start rounded-md bg-violet-100 px-2 py-0.5 text-violet-900" : ""
        }`}
      >
        <span aria-hidden>{PAYMENT_ICON[order.payment]}</span>{" "}
        {t("total", { payment: tp(order.payment), total: formatAed(order.total_aed, locale) })}
      </p>
      {order.payment === "card" && order.status === "accepted" && (
        <p className="text-sm font-semibold text-violet-900">{t("bringMachine")}</p>
      )}

      {failed && <p role="alert" className="text-sm text-red-700">{t("updateFailed")}</p>}

      {isNew && (
        <div className="mt-1 grid grid-cols-2 gap-2">
          <Button variant="success" size="lg" className={STACKED} disabled={busy} onClick={() => move("accepted")}>
            <span className="text-2xl leading-none" aria-hidden>
              ✓
            </span>
            {t("accept")}
          </Button>
          <Button
            variant={confirmReject ? "danger" : "secondary"}
            className={STACKED}
            size="lg"
            disabled={busy}
            onClick={() => (confirmReject ? move("rejected") : setConfirmReject(true))}
            onBlur={() => setConfirmReject(false)}
          >
            <span className="text-2xl leading-none" aria-hidden>
              ✕
            </span>
            {confirmReject ? t("confirmReject") : t("reject")}
          </Button>
        </div>
      )}
      {order.status === "accepted" && (
        <Button size="lg" className="mt-1" disabled={busy} onClick={() => move("out_for_delivery")}>
          🛵 {t("outForDelivery")}
        </Button>
      )}
      {order.status === "out_for_delivery" && (
        <Button variant="success" size="lg" className="mt-1" disabled={busy} onClick={() => move("delivered")}>
          ✓ {t("delivered")}
        </Button>
      )}
      {(order.status === "accepted" || order.status === "out_for_delivery") && (
        <Button
          variant={confirmCancel ? "danger" : "secondary"}
          disabled={busy}
          onClick={() => (confirmCancel ? move("cancelled") : setConfirmCancel(true))}
          onBlur={() => setConfirmCancel(false)}
        >
          ✕ {confirmCancel ? t("confirmCancel") : t("cancel")}
        </Button>
      )}
    </article>
  );
}
