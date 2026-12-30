"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { buttonClasses } from "@/components/ui/button";
import { formatAed } from "@/lib/format";
import { localized } from "@/lib/menu";
import { customerStep, isFinal, type OrderStatus } from "@/lib/orders/status";
import type { CustomerOrder } from "@/lib/orders/types";
import { useLiveOrder } from "./use-live-order";

const STEPS = ["sent", "accepted", "onTheWay", "delivered"] as const;

const BADGE: Record<OrderStatus, { icon: string; className: string }> = {
  new: { icon: "…", className: "bg-neutral-200 text-neutral-600" },
  accepted: { icon: "✓", className: "bg-blue-100 text-blue-600" },
  out_for_delivery: { icon: "→", className: "bg-green-100 text-green-700 rtl:-scale-x-100" },
  delivered: { icon: "✓", className: "bg-green-600 text-white" },
  rejected: { icon: "✕", className: "bg-red-100 text-red-600" },
  cancelled: { icon: "✕", className: "bg-red-100 text-red-600" },
};

export function OrderStatusView({ token, initial }: { token: string; initial: CustomerOrder }) {
  const t = useTranslations("customer.order");
  const tc = useTranslations("common");
  const locale = useLocale();
  const order = useLiveOrder(token, initial);
  const step = customerStep(order.status);
  const badge = BADGE[order.status];

  return (
    <main className="flex flex-1 flex-col gap-4 px-4 pt-6 pb-6">
      <div className="flex flex-col items-center gap-2 text-center" aria-live="polite">
        <div
          className={`flex size-20 items-center justify-center rounded-full text-3xl font-bold ${badge.className}`}
          aria-hidden
        >
          {badge.icon}
        </div>
        <h2 className="text-2xl font-bold">{t(`title.${order.status}`)}</h2>
        <p className="text-neutral-600">{t(`subtitle.${order.status}`)}</p>
      </div>

      {step !== null && (
        <ol className="flex flex-col gap-3 rounded-xl border border-neutral-200 p-4">
          {STEPS.map((key, i) => (
            <li key={key} className="flex items-center gap-3">
              <span
                aria-hidden
                className={`size-3.5 rounded-full ${
                  i === step
                    ? "bg-blue-600"
                    : i < step
                      ? "bg-neutral-900"
                      : "border-2 border-neutral-300"
                }`}
              />
              <span
                className={
                  i === step ? "font-semibold" : i < step ? "text-neutral-900" : "text-neutral-500"
                }
                aria-current={i === step ? "step" : undefined}
              >
                {t(`steps.${key}`)}
              </span>
            </li>
          ))}
        </ol>
      )}

      <div className="rounded-xl bg-neutral-100 p-4 text-sm">
        <p className="font-semibold">
          {t("summary", {
            number: order.short_number,
            payment: tc(`payment.${order.payment}`),
            total: formatAed(order.total_aed, locale),
          })}
        </p>
        <p className="text-neutral-600">
          {order.items.map((i) => `${i.qty}× ${localized(i.name, locale)}`).join(tc("listSeparator"))}
        </p>
        <p className="text-neutral-600">{order.building_flat}</p>
      </div>

      <div className="mt-auto flex flex-col gap-2">
        {order.cafeteria.phone && (
          <a href={`tel:${order.cafeteria.phone}`} className={buttonClasses("secondary", "lg")}>
            {t("call")}
          </a>
        )}
        {isFinal(order.status) && (
          <Link href={`/${order.cafeteria.slug}`} className={buttonClasses("primary", "lg")}>
            {t("orderAgain")}
          </Link>
        )}
      </div>
    </main>
  );
}
