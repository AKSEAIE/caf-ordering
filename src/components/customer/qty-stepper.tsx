"use client";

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
  const btn =
    "flex size-10 items-center justify-center rounded-lg bg-neutral-900 text-xl font-bold text-white active:bg-neutral-700";

  return (
    <div className="flex shrink-0 items-center gap-2">
      {qty > 0 && (
        <>
          <button type="button" aria-label={removeLabel} onClick={onRemove} className={btn}>
            −
          </button>
          <span className="min-w-6 text-center text-lg font-semibold tabular-nums" aria-live="polite">
            {qty}
          </span>
        </>
      )}
      <button type="button" aria-label={addLabel} onClick={onAdd} className={btn}>
        +
      </button>
    </div>
  );
}
