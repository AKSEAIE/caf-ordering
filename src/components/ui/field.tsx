import type { ReactNode } from "react";

// One look for every input and select.
export const inputClass =
  "w-full min-h-12 rounded border border-line-strong bg-white px-3 text-base font-normal text-ink placeholder:text-ink-soft";

export const labelClass = "text-base font-semibold text-ink";

// Label above, then the input. A hint only for what people can't guess.
export function Field({ label, hint, children }: { label: string; hint?: string; children: ReactNode }) {
  return (
    <label className={`flex min-w-0 flex-col gap-1 ${labelClass}`}>
      {label}
      {children}
      {hint && <span className="text-sm font-normal text-ink-soft">{hint}</span>}
    </label>
  );
}
