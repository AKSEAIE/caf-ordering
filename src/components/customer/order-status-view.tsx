"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { fullAddress } from "@/lib/orders/address";
import { formatAed } from "@/lib/format";
import { localized } from "@/lib/menu";
import { customerStep, isFinal } from "@/lib/orders/status";
import type { CustomerOrder } from "@/lib/orders/types";
import { useLiveOrder } from "./use-live-order";

const STEPS = ["sent", "accepted", "onTheWay", "delivered"] as const;

export function OrderStatusView({ token, initial }: { token: string; initial: CustomerOrder }) {
  const t = useTranslations("customer.order");
  const tc = useTranslations("common");
  const locale = useLocale();
  const order = useLiveOrder(token, initial);
  const step = customerStep(order.status);

  return (
    <main className="flex flex-1 flex-col gap-6 px-4 pt-6 pb-4">
      <div aria-live="polite">
        <p className="font-semibold">{t("number", { number: order.short_number })}</p>
        <h2 className={`text-2xl font-bold ${step === null ? "text-alert" : ""}`}>{t(`title.${order.status}`)}</h2>
        <p className="text-lg">{t(`subtitle.${order.status}`)}</p>
      </div>

      {step !== null && (
        <ol>
          {STEPS.map((key, i) => {
            const done = i <= step;
            return (
              <li key={key} className="relative flex gap-3 pb-5 last:pb-0" aria-current={i === step ? "step" : undefined}>
                {i < STEPS.length - 1 && (
                  <span
                    aria-hidden
                    className={`absolute start-3 top-7 bottom-0 w-0.5 -translate-x-1/2 rtl:translate-x-1/2 ${i < step ? "bg-go" : "bg-line"}`}
                  />
                )}
                <span
                  aria-hidden
                  className={`flex size-6 shrink-0 items-center justify-center rounded-full ${
                    done ? "bg-go text-white" : "border-2 border-line-strong"
                  }`}
                >
                  {done && <Icon name="check" className="size-4" />}
                </span>
                <span className={i === step ? "font-bold" : done ? "" : "text-ink-soft"}>{t(`steps.${key}`)}</span>
              </li>
            );
          })}
        </ol>
      )}

      <div className="border-t border-line pt-4">
        <ul>
          {order.items.map((item, i) => (
            <li key={i}>
              <span className="font-semibold tabular-nums">{item.qty}×</span> {localized(item.name, locale)}
            </li>
          ))}
        </ul>
        <p className="mt-2 flex items-center gap-2 text-lg font-bold">
          <Icon name={order.payment} />
          {tc(`payment.${order.payment}`)}
          <span className="ms-auto tabular-nums">{formatAed(order.total_aed, locale)}</span>
        </p>
        <p className="mt-2 text-ink-soft">{fullAddress(order)}</p>
      </div>

      <div className="mt-auto flex flex-col gap-2">
        {order.cafeteria.phone && (
          <a href={`tel:${order.cafeteria.phone}`} className={buttonClasses("secondary", "lg")}>
            <Icon name="phone" />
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
