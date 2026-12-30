"use client";

import { useState, type ReactNode } from "react";
import { Icon, type IconName } from "./icon";

// A list row that opens to show its form, so a page isn't a wall of inputs.
export function Fold({
  title,
  aside,
  icon,
  open = false,
  children,
}: {
  title: string;
  aside?: ReactNode;
  icon?: IconName;
  open?: boolean;
  children: ReactNode;
}) {
  // Only how it starts: a later render must not shut a row someone is using.
  const [initiallyOpen] = useState(open);
  return (
    <details open={initiallyOpen} className="group border-b border-line first:border-t">
      <summary className="flex min-h-14 list-none flex-wrap items-center gap-x-4 gap-y-1 py-2 hover:bg-wash [&::-webkit-details-marker]:hidden">
        {icon && <Icon name={icon} />}
        <span className="me-auto text-lg font-semibold">{title}</span>
        {aside}
        <Icon name="next" className="size-5 group-open:rotate-90 rtl:group-open:rotate-90" />
      </summary>
      <div className="flex flex-col gap-4 pt-2 pb-6">{children}</div>
    </details>
  );
}
