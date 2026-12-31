"use client";

import { useTranslations } from "next-intl";
import { OrderAgain } from "@/components/customer/order-again";
import { buttonClasses } from "@/components/ui/button";
import type { PastOrder } from "@/lib/my-cafeterias";
import { isFinal } from "@/lib/orders/status";
import { OrderSummary } from "./order-summary";
import { canOrder, type HomeData } from "./use-home-data";

export function EarlierOrders({ past, data }: { past: readonly PastOrder[]; data: HomeData }) {
  const t = useTranslations("customer.home");
  const orders = past.flatMap(({ token }) => {
    const order = data.orders.get(token);
    return order ? [{ token, order }] : [];
  });
  if (orders.length === 0) return null;

  return (
    <section>
      <h2 className="text-xl">{t("earlier")}</h2>
      <ul className="divide-y divide-line">
        {orders.map(({ token, order }) => (
          <li key={token} className="flex flex-col gap-3 py-4">
            <OrderSummary token={token} order={order} />
            {isFinal(order.status) && canOrder(data, order.cafeteria.slug) && (
              <OrderAgain
                slug={order.cafeteria.slug}
                token={token}
                className={buttonClasses("secondary", "md", "self-start")}
              />
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
