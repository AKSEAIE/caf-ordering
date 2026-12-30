"use client";

import { useLocale, useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { Tag } from "@/components/ui/tag";
import { formatAed } from "@/lib/format";
import { localized } from "@/lib/menu";
import { elapsedMinutes, mapsUrl, needsAttention, type BoardOrder } from "@/lib/orders/board";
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

  const alerting = needsAttention(order);

  return (
    <article className={`overflow-hidden rounded border-2 bg-white ${alerting ? "border-sign" : "border-line-strong"}`}>
      <header className={`flex items-center gap-3 px-3 py-1 ${alerting ? "bg-sign text-white" : "bg-wash"}`}>
        <span className="text-2xl font-bold tabular-nums">{t("number", { number: order.short_number })}</span>
        <span className="flex items-center gap-1.5 font-semibold">
          {order.source === "phone" && <Icon name="phone" />}
          {ts(order.source)}
        </span>
        <span className="ms-auto tabular-nums">
          {minutes === 0 ? t("justNow") : t("minutes", { count: minutes })}
        </span>
      </header>

      <div className="flex flex-col gap-2 p-3">
        <ul className="text-lg font-semibold">
          {order.order_items.map((item, i) => (
            <li key={i}>
              <span className="tabular-nums">{item.qty}×</span> {localized(item.name, locale)}
            </li>
          ))}
        </ul>

        <div>
          <p className="flex flex-wrap items-center gap-x-3">
            {order.building_flat}
            {order.lat !== null && order.lng !== null && (
              <a
                href={mapsUrl(order.lat, order.lng)}
                target="_blank"
                rel="noreferrer"
                className="inline-flex min-h-11 items-center gap-1 underline"
              >
                <Icon name="pin" />
                {t("pin")}
              </a>
            )}
          </p>
          <p className="flex flex-wrap items-center gap-x-3">
            {order.customer_name}
            <a href={`tel:${order.customer_phone}`} dir="ltr" className="inline-flex min-h-11 items-center underline">
              {order.customer_phone}
            </a>
          </p>
        </div>

        <p className="flex items-center gap-2 border-t border-line pt-2 text-lg font-bold">
          {order.payment === "card" ? (
            <Tag tone="look">
              <Icon name="card" />
              {tp("card")}
            </Tag>
          ) : (
            <>
              <Icon name="cash" />
              {tp("cash")}
            </>
          )}
          <span className="ms-auto tabular-nums">{formatAed(order.total_aed, locale)}</span>
        </p>
        {order.payment === "card" && order.status === "accepted" && <Notice tone="look">{t("bringMachine")}</Notice>}

        {failed && <Notice tone="error">{t("updateFailed")}</Notice>}

        {isNew && (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="success" size="lg" className={STACKED} disabled={busy} onClick={() => move("accepted")}>
              <Icon name="check" className="size-7" />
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
              <Icon name="cross" className="size-7" />
              {confirmReject ? t("confirmReject") : t("reject")}
            </Button>
          </div>
        )}
        {order.status === "accepted" && (
          <Button size="lg" disabled={busy} onClick={() => move("out_for_delivery")}>
            <Icon name="scooter" className="size-6" />
            {t("outForDelivery")}
          </Button>
        )}
        {order.status === "out_for_delivery" && (
          <Button variant="success" size="lg" disabled={busy} onClick={() => move("delivered")}>
            <Icon name="check" className="size-6" />
            {t("delivered")}
          </Button>
        )}
        {(order.status === "accepted" || order.status === "out_for_delivery") && (
          <Button
            variant={confirmCancel ? "danger" : "secondary"}
            disabled={busy}
            onClick={() => (confirmCancel ? move("cancelled") : setConfirmCancel(true))}
            onBlur={() => setConfirmCancel(false)}
          >
            {confirmCancel ? t("confirmCancel") : t("cancel")}
          </Button>
        )}
      </div>
    </article>
  );
}
