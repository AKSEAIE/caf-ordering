"use client";

import { useTranslations } from "next-intl";
import { createContext, use, useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { alertSummary, type BoardOrder } from "@/lib/orders/board";
import type { OrderStatus } from "@/lib/orders/status";
import { Alarm, useRepeatingAlarm, useWakeLock } from "./alarm";
import { useBoardOrders } from "./use-board-orders";

type ShiftCafeteria = { id: string; name: string; isOpen: boolean; isOwner: boolean };

type Shift = {
  cafeteria: ShiftCafeteria;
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
  cafeteria: ShiftCafeteria;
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
      <div className="flex min-h-dvh flex-col">
        {!online && (
          <p role="status" className="bg-awning px-4 py-2 font-semibold print:hidden">
            {t("board.offline")}
          </p>
        )}
        {alert && (
          <div role="alert" className="flex flex-wrap items-center gap-x-4 bg-alert px-4 py-3 text-white print:hidden">
            <span className="text-xl font-bold">
              <Icon name="bell" className="me-2 inline size-7 align-middle" />
              {t("board.alert", {
                number: alert.newest.short_number,
                source: t(`source.${alert.newest.source}`),
              })}
              {alert.count > 1 && ` ${t("board.alertMore", { count: alert.count - 1 })}`}
            </span>
            <span className="ms-auto">{t("board.alertHint")}</span>
          </div>
        )}

        {children}

        {!started && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-ink/80 p-4">
            <div className="flex w-full max-w-sm flex-col gap-3 rounded bg-white p-6">
              <h2 className="text-2xl font-bold">{t("shift.title")}</h2>
              <p className="text-lg">{t("shift.body")}</p>
              <Button
                size="lg"
                className="mt-2 w-full"
                onClick={() => {
                  alarm.unlock();
                  setStarted(true);
                }}
              >
                <Icon name="bell" />
                {t("shift.start")}
              </Button>
            </div>
          </div>
        )}
      </div>
    </ShiftContext>
  );
}
