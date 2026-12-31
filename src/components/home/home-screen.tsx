"use client";

import { useTranslations } from "next-intl";
import { Notice } from "@/components/ui/notice";
import { NO_CAFETERIAS, NO_ORDERS, storageKeys, useStored } from "@/lib/local-store";
import { AddCafeteria } from "./add-cafeteria";
import { CafeteriaList } from "./cafeteria-list";
import { EarlierOrders } from "./earlier-orders";
import { InstallHint } from "./install-hint";
import { LatestOrder } from "./latest-order";
import { useCarriedOver } from "./use-carried-over";
import { canOrder, useHomeData } from "./use-home-data";
import { Welcome } from "./welcome";

const SHOWN_ORDERS = 3;

export function HomeScreen() {
  const t = useTranslations("customer.home");
  const saved = useStored(storageKeys.cafeterias, NO_CAFETERIAS);
  const past = useStored(storageKeys.orders, NO_ORDERS).slice(0, SHOWN_ORDERS);
  const data = useHomeData(
    saved.map((c) => c.slug),
    past,
  );
  const filling = useCarriedOver();
  const isNew = !filling && saved.length === 0 && past.length === 0;
  const loading = data.cafeterias === null && !data.failed;
  const [latest, ...earlier] = past;
  const latestOrder = latest && data.orders.get(latest.token);

  // Under the black sign there is always saffron, as on the menu.
  return (
    <main className="flex flex-1 flex-col">
      {isNew ? (
        <Welcome />
      ) : latest && (latestOrder || loading) ? (
        <LatestOrder token={latest.token} order={latestOrder} isOpen={canOrder(data, latest.slug)} />
      ) : (
        <div className="h-3 bg-awning" />
      )}
      <div className="flex flex-col gap-8 px-4 pt-5 pb-8">
        {data.failed && <Notice tone="error">{t("offline")}</Notice>}
        {saved.length > 0 && <CafeteriaList saved={saved} live={data.cafeterias} />}
        <EarlierOrders past={earlier} data={data} />
        <AddCafeteria first={isNew} />
        {saved.length > 0 && <InstallHint />}
      </div>
    </main>
  );
}
