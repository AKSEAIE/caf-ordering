import type { ReactNode } from "react";

// Dark bar on every staff and admin page. Customers get the cafeteria's signboard.
export function TopBar({ title, children }: { title: ReactNode; children?: ReactNode }) {
  return (
    <header className="order-first flex flex-wrap items-center gap-x-4 gap-y-2 bg-ink px-4 py-3 text-white print:hidden">
      <div className="text-xl font-bold">{title}</div>
      <div className="ms-auto flex flex-wrap items-center gap-2">{children}</div>
    </header>
  );
}
