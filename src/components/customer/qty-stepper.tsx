"use client";

import { Icon } from "@/components/ui/icon";

// "+" on its own, or "− 2 +" once the item is in the cart.
export function QtyStepper({
  qty,
  onAdd,
  onRemove,
  addLabel,
  removeLabel,
}: {
  qty: number;
  onAdd: () => void;
  onRemove: () => void;
  addLabel: string;
  removeLabel: string;
}) {
  const btn = "flex size-11 items-center justify-center hover:bg-wash active:bg-line";

  return (
    <div className="flex shrink-0 items-center overflow-hidden rounded border border-ink bg-white">
      {qty > 0 && (
        <>
          <button type="button" aria-label={removeLabel} onClick={onRemove} className={btn}>
            <Icon name="minus" />
          </button>
          <span className="min-w-6 text-center text-lg font-bold tabular-nums" aria-live="polite">
            {qty}
          </span>
        </>
      )}
      <button type="button" aria-label={addLabel} onClick={onAdd} className={btn}>
        <Icon name="plus" />
      </button>
    </div>
  );
}
