"use client";

import { useTranslations } from "next-intl";
import { createContext, use, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { alertSummary, type BoardOrder } from "@/lib/orders/board";
import type { OrderStatus } from "@/lib/orders/status";
import { Alarm, useRepeatingAlarm, useWakeLock } from "./alarm";
import { useBoardOrders } from "./use-board-orders";

type Shift = {
  cafeteria: { id: string; name: string };
  orders: BoardOrder[];
  setStatus: (id: string, status: OrderStatus) => Promise<boolean>;
};

const ShiftContext = createContext<Shift | null>(null);

export function useShift(): Shift {
  const shift = use(ShiftContext);
  if (!shift) throw new Error("useShift outside ShiftProvider");
  return shift;
}

// Wraps every staff screen of a shift (board and phone order), so live
// orders, the alarm and the wake lock keep running while staff move between
// them: a link order that arrives mid phone-call still rings.
export function ShiftProvider({
  cafeteria,
  initialOrders,
  children,
}: {
  cafeteria: { id: string; name: string };
  initialOrders: BoardOrder[];
  children: ReactNode;
}) {
  const t = useTranslations("staff");
  const { orders, online, setStatus } = useBoardOrders(cafeteria.id, initialOrders);
  const [alarm] = useState(() => new Alarm());
  const [started, setStarted] = useState(false);
  const alert = alertSummary(orders);

  useRepeatingAlarm(alarm, started && alert !== null);
  useWakeLock(started);

  return (
    <ShiftContext value={{ cafeteria, orders, setStatus }}>
      <div className="flex min-h-dvh flex-col bg-neutral-50">
        {!online && (
          <p role="status" className="bg-amber-400 px-4 py-2 font-semibold text-amber-950">
            {t("board.offline")}
          </p>
        )}
        {alert && (
          <div role="alert" className="flex flex-wrap items-center gap-x-4 bg-red-600 px-4 py-3 text-white">
            <span className="text-lg font-bold">
              🔔{" "}
              {t("board.alert", {
                number: alert.newest.short_number,
                source: t(`source.${alert.newest.source}`),
              })}
              {alert.count > 1 && ` ${t("board.alertMore", { count: alert.count - 1 })}`}
            </span>
            <span className="ms-auto text-sm">{t("board.alertHint")}</span>
          </div>
        )}

        {children}

        {!started && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-black/60 p-6">
            <div className="flex max-w-sm flex-col items-center gap-4 rounded-2xl bg-white p-6 text-center">
              <span className="text-5xl" aria-hidden>
                🔔
              </span>
              <h2 className="text-2xl font-bold">{t("shift.title")}</h2>
              <p className="text-neutral-600">{t("shift.body")}</p>
              <Button
                size="lg"
                variant="success"
                className="w-full"
                onClick={() => {
                  alarm.unlock();
                  setStarted(true);
                }}
              >
                {t("shift.start")}
              </Button>
            </div>
          </div>
        )}
      </div>
    </ShiftContext>
  );
}
