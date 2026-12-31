"use client";

import { useTranslations } from "next-intl";
import { ScanPicture } from "./scan-picture";

const STEPS = ["step1", "step2", "step3"] as const;

// What the app is for, shown until the first cafeteria is added.
export function Welcome() {
  const t = useTranslations("customer.home");
  return (
    <section className="flex flex-col gap-6 bg-awning px-4 pt-6 pb-6">
      <ScanPicture />
      <ol className="flex flex-col gap-3 text-lg">
        {STEPS.map((step, i) => (
          <li key={step} className="flex items-start gap-3">
            <span
              aria-hidden
              className="flex size-7 shrink-0 items-center justify-center rounded-full bg-ink text-base text-white"
            >
              {i + 1}
            </span>
            {t(step)}
          </li>
        ))}
      </ol>
    </section>
  );
}
