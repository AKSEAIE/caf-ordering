"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { signOut } from "@/app/staff/actions";
import { Button, buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Notice } from "@/components/ui/notice";
import { TopBar } from "@/components/ui/top-bar";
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
      <TopBar title={<h1>{cafeteria.name}</h1>}>
        <StaffLanguageSelect />
        {cafeteria.isOwner && (
          <Link href="/staff/menu" className={buttonClasses("bar")}>
            <Icon name="menu" />
            {t("manage.menu.title")}
          </Link>
        )}
        <Link href="/staff/records" className={buttonClasses("bar")}>
          <Icon name="book" />
          {t("records.title")}
        </Link>
        <Link href="/staff/phone-order" className={buttonClasses("bar")}>
          <Icon name="phone" />
          {t("phoneOrder.open")}
        </Link>
        <form action={signOut}>
          <Button type="submit" variant="bar">
            {t("signOut")}
          </Button>
        </form>
      </TopBar>

      {!cafeteria.isOpen && (
        <div className="px-4 pt-4">
          <Notice tone="look">
            {t("board.closed")}{" "}
            {cafeteria.isOwner && (
              <Link href="/staff/menu" className="font-semibold underline">
                {t("manage.goToMenu")}
              </Link>
            )}
          </Notice>
        </div>
      )}
      <main className="grid flex-1 grid-cols-1 divide-line max-md:divide-y md:grid-cols-3 md:divide-x">
        {BOARD_COLUMNS.map((column) => (
          <section key={column} className="flex flex-col gap-3 p-4">
            <h2 className="text-lg font-bold">
              {t(`board.columns.${column}`, { count: columns[column].length })}
            </h2>
            {columns[column].length === 0 && <p className="text-ink-soft">{t("board.empty")}</p>}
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
