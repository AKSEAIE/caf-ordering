"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { OrderAgain } from "@/components/customer/order-again";
import { buttonClasses } from "@/components/ui/button";
import { isFinal } from "@/lib/orders/status";
import type { CustomerOrder } from "@/lib/orders/types";
import { OrderSummary } from "./order-summary";

const button = buttonClasses("primary", "lg", "w-full");

// The first thing a regular sees: follow the order on its way, or repeat the
// last one. Keeps its place while loading, so the list below doesn't jump.
export function LatestOrder({
  token,
  order,
  isOpen,
}: {
  token: string;
  order: CustomerOrder | undefined;
  isOpen: boolean;
}) {
  const t = useTranslations("customer.home");
  const th = useTranslations("customer.header");

  return (
    <section className="flex min-h-52 flex-col gap-3 bg-awning px-4 pt-4 pb-5">
      <h2 className="text-xl">{t("latest")}</h2>
      {order && (
        <>
          <OrderSummary token={token} order={order} />
          {!isFinal(order.status) ? (
            <Link href={`/${order.cafeteria.slug}/order/${token}`} className={button}>
              {t("track")}
            </Link>
          ) : isOpen ? (
            <OrderAgain slug={order.cafeteria.slug} token={token} className={button} />
          ) : (
            <p>{th("closed")}</p>
          )}
        </>
      )}
    </section>
  );
}
