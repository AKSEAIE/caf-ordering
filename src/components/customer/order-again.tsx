"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { NO_ORDERS, storageKeys, useStored, writeStored } from "@/lib/local-store";

// Puts a past order's items back in the cart and goes to checkout. An order
// made on another phone isn't remembered here, so that opens the menu instead.
export function OrderAgain({ slug, token, className }: { slug: string; token: string; className: string }) {
  const t = useTranslations("customer.order");
  const past = useStored(storageKeys.orders, NO_ORDERS).find((o) => o.token === token);

  return (
    <Link
      href={past ? `/${slug}/checkout` : `/${slug}`}
      onClick={() => past && writeStored(storageKeys.cart(slug), past.cart)}
      className={className}
    >
      {t("orderAgain")}
    </Link>
  );
}
