import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import {
  addMenuItem,
  addStaffLogin,
  deleteMenuItem,
  removeStaffLogin,
  setMenuItemAvailable,
  setStaffPassword,
  updateCafeteria,
  updateMenuItem,
} from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { OrderStats } from "@/components/admin/order-stats";
import { CafeteriaFields, Field, MenuItemFields, inputClass } from "@/components/admin/fields";
import { Button, buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/require-admin";
import { MIN_PASSWORD } from "@/lib/admin/parse";
import { formatAed } from "@/lib/format";
import type { LocalizedText } from "@/lib/menu";
import { WINDOW_DAYS, dubaiDate, fillDays } from "@/lib/orders/pilot-stats";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function load(id: string) {
  if (!UUID.test(id)) notFound();
  const db = await requireAdmin();
  const [cafeteria, menu, staff, counts] = await Promise.all([
    db.from("cafeterias").select("*").eq("id", id).maybeSingle(),
    db.from("menu_items").select("*").eq("cafeteria_id", id).order("sort_order").order("created_at"),
    db.from("staff_users").select("user_id, created_at").eq("cafeteria_id", id).order("created_at"),
    db.rpc("daily_order_counts", { p_cafeteria_id: id, p_days: WINDOW_DAYS * 2 }),
  ]);
  if (counts.error) throw counts.error;
  if (cafeteria.error) throw cafeteria.error;
  if (menu.error) throw menu.error;
  if (staff.error) throw staff.error;
  if (!cafeteria.data) notFound();

  // A pilot has a handful of staff; look each one up for their email.
  const logins = await Promise.all(
    staff.data.map(async (s) => {
      const { data } = await db.auth.admin.getUserById(s.user_id);
      return { userId: s.user_id, email: data.user?.email ?? "?" };
    }),
  );
  const days = fillDays(counts.data, dubaiDate(new Date()), WINDOW_DAYS * 2);
  return { cafeteria: cafeteria.data, menu: menu.data, logins, days };
}

export async function generateMetadata({ params }: PageProps<"/admin/[id]">): Promise<Metadata> {
  const { cafeteria } = await load((await params).id);
  return { title: cafeteria.name };
}

export default async function CafeteriaAdminPage({ params }: PageProps<"/admin/[id]">) {
  const { cafeteria, menu, logins, days } = await load((await params).id);
  const t = await getTranslations("admin");

  return (
    <>
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/admin" className="text-sm text-blue-700 underline">
          {t("back")}
        </Link>
        <h1 className="basis-full text-2xl font-bold">{cafeteria.name}</h1>
        <Link href={`/${cafeteria.slug}`} target="_blank" className={buttonClasses("secondary")}>
          {t("cafeteria.customerLink")} ↗
        </Link>
        <Link href={`/admin/${cafeteria.id}/qr`} className={buttonClasses("secondary")}>
          ▦ {t("cafeteria.qr")}
        </Link>
      </div>

      <OrderStats days={days} />

      <section className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold">{t("cafeteria.settings")}</h2>
        <ActionForm action={updateCafeteria} className="flex flex-col gap-3">
          <input type="hidden" name="id" value={cafeteria.id} />
          <CafeteriaFields value={cafeteria} />
          <Button type="submit" className="self-start">
            {t("save")}
          </Button>
        </ActionForm>
      </section>

      <section className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold">{t("menu.title")}</h2>
        {menu.length === 0 && <p className="text-neutral-500">{t("menu.empty")}</p>}
        <ul className="flex flex-col gap-3">
          {menu.map((item) => {
            const name = (item.name as LocalizedText).en;
            return (
              <li
                key={item.id}
                className={`flex flex-col gap-2 rounded-lg border p-3 ${
                  item.is_available ? "border-neutral-200" : "border-amber-300 bg-amber-50"
                }`}
              >
                <ActionForm id={`item-${item.id}`} action={updateMenuItem} className="flex flex-col gap-2">
                  <input type="hidden" name="id" value={item.id} />
                  <MenuItemFields
                    value={{
                      name: item.name as LocalizedText,
                      category: item.category as LocalizedText,
                      price_aed: item.price_aed,
                      sort_order: item.sort_order,
                    }}
                  />
                </ActionForm>
                <div className="flex flex-wrap items-center gap-2">
                  <Button type="submit" form={`item-${item.id}`}>
                    {t("save")}
                  </Button>
                  <ActionForm action={setMenuItemAvailable} quiet>
                    <input type="hidden" name="id" value={item.id} />
                    <input type="hidden" name="available" value={String(!item.is_available)} />
                    <Button type="submit" variant={item.is_available ? "secondary" : "success"}>
                      {item.is_available ? t("menu.markSoldOut") : t("menu.markAvailable")}
                    </Button>
                  </ActionForm>
                  {!item.is_available && (
                    <span className="text-sm font-semibold text-amber-800">{t("menu.soldOut")}</span>
                  )}
                  <span className="ms-auto text-sm text-neutral-500">{formatAed(item.price_aed, "en")}</span>
                  <ActionForm action={deleteMenuItem} confirm={t("menu.confirmDelete", { name })} quiet>
                    <input type="hidden" name="id" value={item.id} />
                    <Button type="submit" variant="danger">
                      {t("menu.delete")}
                    </Button>
                  </ActionForm>
                </div>
              </li>
            );
          })}
        </ul>

        <div className="flex flex-col gap-2 rounded-lg border border-dashed border-neutral-300 p-3">
          <h3 className="font-semibold">{t("menu.addTitle")}</h3>
          <ActionForm action={addMenuItem} resetOnSave className="flex flex-col gap-2">
            <input type="hidden" name="cafeteria_id" value={cafeteria.id} />
            <MenuItemFields value={{ name: { en: "" }, category: { en: "" }, sort_order: menu.length + 1 }} />
            <Button type="submit" className="self-start">
              + {t("menu.add")}
            </Button>
          </ActionForm>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold">{t("staff.title")}</h2>
        {logins.length === 0 && <p className="text-amber-800">{t("staff.empty")}</p>}
        <ul className="flex flex-col divide-y divide-neutral-200">
          {logins.map((login) => (
            <li key={login.userId} className="flex flex-wrap items-end gap-3 py-2">
              <span className="min-w-48 flex-1 font-medium" dir="ltr">
                {login.email}
              </span>
              <ActionForm action={setStaffPassword} resetOnSave className="flex flex-wrap items-end gap-2">
                <input type="hidden" name="user_id" value={login.userId} />
                <Field label={t("staff.newPassword")}>
                  <input
                    name="password"
                    type="text"
                    required
                    minLength={MIN_PASSWORD}
                    autoComplete="off"
                    dir="ltr"
                    className={inputClass}
                  />
                </Field>
                <Button type="submit" variant="secondary">
                  {t("staff.setPassword")}
                </Button>
              </ActionForm>
              <ActionForm
                action={removeStaffLogin}
                confirm={t("staff.confirmRemove", { email: login.email })}
                quiet
              >
                <input type="hidden" name="user_id" value={login.userId} />
                <Button type="submit" variant="danger">
                  {t("staff.remove")}
                </Button>
              </ActionForm>
            </li>
          ))}
        </ul>

        <ActionForm action={addStaffLogin} resetOnSave className="flex flex-wrap items-end gap-2">
          <input type="hidden" name="cafeteria_id" value={cafeteria.id} />
          <Field label={t("staff.email")}>
            <input name="email" type="email" required autoComplete="off" dir="ltr" className={inputClass} />
          </Field>
          <Field label={t("staff.password")} hint={t("staff.passwordHint")}>
            <input
              name="password"
              type="text"
              required
              minLength={MIN_PASSWORD}
              autoComplete="off"
              dir="ltr"
              className={inputClass}
            />
          </Field>
          <Button type="submit">+ {t("staff.add")}</Button>
        </ActionForm>
      </section>
    </>
  );
}
