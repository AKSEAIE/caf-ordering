import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { createCafeteria } from "@/app/admin/actions";
import { ActionForm } from "@/components/manage/action-form";
import { CafeteriaFields } from "@/components/manage/fields";
import { Button } from "@/components/ui/button";
import { Fold } from "@/components/ui/fold";
import { Icon } from "@/components/ui/icon";
import { Tag } from "@/components/ui/tag";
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
      <section className="flex flex-col gap-3">
        <h1 className="text-2xl font-bold">{t("list.title")}</h1>
        {data.length === 0 && <p>{t("list.empty")}</p>}
        <ul className="divide-y divide-line border-y border-line">
          {data.map((c) => (
            <li key={c.id}>
              <Link href={`/admin/${c.id}`} className="flex min-h-16 flex-wrap items-center gap-x-4 gap-y-1 py-3 hover:bg-wash">
                <span className="text-lg font-semibold">{c.name}</span>
                <span className="text-ink-soft" dir="ltr">
                  /{c.slug}
                </span>
                {!c.is_open && <Tag tone="look">{t("list.closed")}</Tag>}
                <span className="ms-auto text-ink-soft">
                  {t("list.items", { count: c.menu_items[0]?.count ?? 0 })}
                </span>
                <Icon name="next" />
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <Fold title={t("cafeteria.newTitle")} open={data.length === 0}>
        <ActionForm action={createCafeteria} className="flex flex-col gap-4">
          <CafeteriaFields />
          <Button type="submit" className="self-start">
            {t("cafeteria.create")}
          </Button>
        </ActionForm>
      </Fold>
    </>
  );
}
