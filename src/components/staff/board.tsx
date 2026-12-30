"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { signOut } from "@/app/staff/actions";
import { Button, buttonClasses } from "@/components/ui/button";
import { BOARD_COLUMNS, groupBoard } from "@/lib/orders/board";
import { StaffLanguageSelect } from "./language-select";
import { OrderCard } from "./order-card";
import { useShift } from "./shift-provider";

const TICK_MS = 30_000;

export function Board() {
  const t = useTranslations("staff");
  const { cafeteria, orders, setStatus } = useShift();
  const now = useNow(TICK_MS);
  const columns = groupBoard(orders);

  return (
    <>
      <header className="order-first flex flex-wrap items-center gap-3 bg-neutral-100 px-4 py-3">
        <h1 className="text-xl font-bold">{t("board.title", { name: cafeteria.name })}</h1>
        <div className="ms-auto flex items-center gap-2">
          <StaffLanguageSelect />
          <Link href="/staff/records" className={buttonClasses("secondary", "lg")}>
            📒 {t("records.title")}
          </Link>
          <Link href="/staff/phone-order" className={buttonClasses("secondary", "lg")}>
            {t("phoneOrder.open")}
          </Link>
          <form action={signOut}>
            <Button type="submit" variant="secondary">
              {t("signOut")}
            </Button>
          </form>
        </div>
      </header>

      <main className="grid flex-1 grid-cols-1 gap-3 p-3 md:grid-cols-3">
        {BOARD_COLUMNS.map((column) => (
          <section key={column} className="flex flex-col gap-3 rounded-xl bg-neutral-200/60 p-3">
            <h2 className="font-semibold text-neutral-700">
              {t(`board.columns.${column}`, { count: columns[column].length })}
            </h2>
            {columns[column].length === 0 && <p className="text-sm text-neutral-500">{t("board.empty")}</p>}
            {columns[column].map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                now={now}
                onStatus={(status) => setStatus(order.id, status)}
              />
            ))}
          </section>
        ))}
      </main>
    </>
  );
}

// Current time, refreshed every `ms` (for "9 min" labels).
function useNow(ms: number) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(timer);
  }, [ms]);
  return now;
}
