import type { ReactNode } from "react";

const TONES = {
  look: "bg-awning text-ink",
  stop: "bg-alert text-white",
  off: "border border-line-strong text-ink-soft",
} as const;

// Marks an exception. Normal states stay plain text.
export function Tag({ tone, children }: { tone: keyof typeof TONES; children: ReactNode }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded px-2 py-0.5 text-sm font-semibold whitespace-nowrap ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
