import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createCafeteria } from "@/app/admin/actions";
import { ActionForm } from "@/components/admin/action-form";
import { CafeteriaFields } from "@/components/admin/fields";
import { Button } from "@/components/ui/button";
import { requireAdmin } from "@/lib/admin/require-admin";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("admin"))("title") };
}

export default async function AdminHome() {
  const db = await requireAdmin();
  const t = await getTranslations("admin");
  const { data, error } = await db
    .from("cafeterias")
    .select("id, name, slug, is_open, menu_items(count)")
    .order("name");
  if (error) throw error;

  return (
    <>
      <section className="flex flex-col gap-2">
        <h1 className="text-2xl font-bold">{t("list.title")}</h1>
        {data.length === 0 && <p className="text-neutral-500">{t("list.empty")}</p>}
        <ul className="divide-y divide-neutral-200 rounded-xl bg-white shadow-sm">
          {data.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/${c.id}`} className="flex items-center gap-3 px-4 py-3 hover:bg-neutral-50">
                <span className="font-semibold">{c.name}</span>
                <span className="text-sm text-neutral-500" dir="ltr">
                  /{c.slug}
                </span>
                <span className="ms-auto text-sm text-neutral-500">
                  {t("list.items", { count: c.menu_items[0]?.count ?? 0 })}
                </span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                    c.is_open ? "bg-green-100 text-green-800" : "bg-neutral-200 text-neutral-600"
                  }`}
                >
                  {c.is_open ? t("list.open") : t("list.closed")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="flex flex-col gap-3 rounded-xl bg-white p-4 shadow-sm">
        <h2 className="text-lg font-bold">{t("cafeteria.newTitle")}</h2>
        <ActionForm action={createCafeteria} className="flex flex-col gap-3">
          <CafeteriaFields />
          <Button type="submit" className="self-start">
            {t("cafeteria.create")}
          </Button>
        </ActionForm>
      </section>
    </>
  );
}
