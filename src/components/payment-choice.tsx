"use client";

import { useTranslations } from "next-intl";
import { PAYMENT_ICON, PAYMENT_METHODS, type PaymentMethod } from "@/lib/orders/payment";

// Two big radio tiles, or just "Cash" where there is no card machine.
export function PaymentChoice({
  label,
  value,
  onChange,
  acceptsCard,
}: {
  label: string;
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  acceptsCard: boolean;
}) {
  const t = useTranslations("common.payment");
  const methods = acceptsCard ? PAYMENT_METHODS : (["cash"] as const);
  return (
    <fieldset>
      <legend className="mb-1 text-sm font-medium text-neutral-700">{label}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {methods.map((method) => (
          <label
            key={method}
            className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded-lg border-2 border-neutral-300 bg-white px-3 text-center leading-tight font-semibold has-checked:border-blue-600 has-checked:bg-blue-50 has-focus-visible:ring-2 has-focus-visible:ring-blue-500"
          >
            <input
              type="radio"
              name="payment"
              value={method}
              checked={value === method}
              onChange={() => onChange(method)}
              className="sr-only"
            />
            <span className="text-2xl leading-none" aria-hidden>
              {PAYMENT_ICON[method]}
            </span>
            {t(method)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
