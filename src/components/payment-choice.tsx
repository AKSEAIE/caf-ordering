"use client";

import { useTranslations } from "next-intl";
import { labelClass } from "@/components/ui/field";
import { Icon } from "@/components/ui/icon";
import { PAYMENT_METHODS, type PaymentMethod } from "@/lib/orders/payment";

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
      <legend className={`mb-1 ${labelClass}`}>{label}</legend>
      <div className="grid auto-cols-fr grid-flow-col gap-2">
        {methods.map((method) => (
          <label
            key={method}
            className="flex min-h-14 cursor-pointer items-center justify-center gap-2 rounded border border-line-strong bg-white px-3 text-center leading-tight font-semibold has-checked:border-ink has-checked:bg-ink has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2 has-focus-visible:outline-ink"
          >
            <input
              type="radio"
              name="payment"
              value={method}
              checked={value === method}
              onChange={() => onChange(method)}
              className="sr-only"
            />
            <Icon name={method} className="size-6" />
            {t(method)}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
