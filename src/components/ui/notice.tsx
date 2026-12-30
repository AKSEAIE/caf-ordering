import type { ReactNode } from "react";

const TONES = {
  plain: "bg-wash",
  look: "bg-awning-tint",
  error: "bg-alert-tint text-alert-hover",
} as const;

// A message in the page. Errors are read out by screen readers.
export function Notice({ tone = "plain", children }: { tone?: keyof typeof TONES; children: ReactNode }) {
  return (
    <p role={tone === "error" ? "alert" : undefined} className={`basis-full rounded px-3 py-2 ${TONES[tone]}`}>
      {children}
    </p>
  );
}
