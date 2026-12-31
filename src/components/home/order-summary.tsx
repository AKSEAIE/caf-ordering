"use client";

import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { formatAed } from "@/lib/format";
import { localized } from "@/lib/menu";
import type { CustomerOrder } from "@/lib/orders/types";

// Where, how much, how it went and what was in it. Opens the order.
export function OrderSummary({ token, order }: { token: string; order: CustomerOrder }) {
  const t = useTranslations("customer.order");
  const tc = useTranslations("common");
  const locale = useLocale();

  return (
    <Link href={`/${order.cafeteria.slug}/order/${token}`} className="block">
      <span className="flex justify-between gap-3 text-lg">
        <span>{order.cafeteria.name}</span>
        <span className="shrink-0 tabular-nums">{formatAed(order.total_aed, locale)}</span>
      </span>
      <span className="block">{order.items.map((i) => `${i.qty}× ${localized(i.name, locale)}`).join(tc("listSeparator"))}</span>
      <span className="block">{t(`title.${order.status}`)}</span>
    </Link>
  );
}
