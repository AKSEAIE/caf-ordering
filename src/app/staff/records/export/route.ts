import { getLocale, getTranslations } from "next-intl/server";
import { formatTime } from "@/lib/dates";
import { localized } from "@/lib/menu";
import { fullAddress } from "@/lib/orders/address";
import { spacedPhone, toCsv } from "@/lib/orders/csv";
import { loadOrders } from "@/lib/orders/load-records";
import { isDay } from "@/lib/orders/records";
import { getStaffContext } from "@/lib/staff";

const MAX_DAYS = 31;

// GET /staff/records/export?from=YYYY-MM-DD&to=YYYY-MM-DD : the orders as a
// file for Excel, in the staff member's language.
export async function GET(request: Request) {
  const { cafeteria } = await getStaffContext();
  if (!cafeteria) return new Response(null, { status: 403 });

  const params = new URL(request.url).searchParams;
  const from = params.get("from");
  const to = params.get("to");
  if (!isDay(from) || !isDay(to) || from > to) return new Response(null, { status: 400 });
  if ((Date.parse(to) - Date.parse(from)) / 86_400_000 >= MAX_DAYS) return new Response(null, { status: 400 });

  const orders = await loadOrders(cafeteria.id, from, to);
  const t = await getTranslations("staff.records.columns");
  const ts = await getTranslations("staff");
  const tc = await getTranslations("common");
  const locale = await getLocale();

  const header = (
    ["date", "number", "time", "source", "name", "phone", "address", "items", "payment", "amount", "status"] as const
  ).map((key) => t(key));
  const rows = orders.map((o) => [
    o.order_date,
    o.short_number,
    formatTime(o.created_at, locale),
    ts(`source.${o.source}`),
    o.customer_name ?? "",
    spacedPhone(o.customer_phone),
    fullAddress(o),
    o.order_items.map((i) => `${i.qty}× ${localized(i.name, locale)}`).join(tc("listSeparator")),
    tc(`payment.${o.payment}`),
    o.total_aed,
    ts(`status.${o.status}`),
  ]);

  const name = `${cafeteria.slug}-${from === to ? from : from.slice(0, 7)}.csv`;
  return new Response(toCsv([header, ...rows]), {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${name}"`,
      "cache-control": "no-store",
    },
  });
}
