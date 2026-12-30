import type { Metadata } from "next";
import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { addOwnItem, deleteOwnItem, setOpen, setOwnItemAvailable, updateOwnItem, updateOwnSettings } from "./actions";
import { ActionForm } from "@/components/manage/action-form";
import { SettingsFields } from "@/components/manage/fields";
import { MenuEditor } from "@/components/manage/menu-editor";
import { Workers } from "@/components/manage/workers";
import { Button, buttonClasses } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { TopBar } from "@/components/ui/top-bar";
import { loadLogins } from "@/lib/manage/logins";
import { requireOwner } from "@/lib/manage/require-owner";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.manage"))("menu.title") };
}

// Where an owner runs their cafeteria: open or closed, the menu, the details.
export default async function OwnerMenuPage() {
  const { cafeteria: own } = await requireOwner();

  const db = await createClient();
  const [cafeteria, menu, logins] = await Promise.all([
    db.from("cafeterias").select("*").eq("id", own.id).single(),
    db.from("menu_items").select("*").eq("cafeteria_id", own.id).order("sort_order").order("created_at"),
    loadLogins(createAdminClient(), own.id),
  ]);
  if (cafeteria.error) throw cafeteria.error;
  if (menu.error) throw menu.error;

  const t = await getTranslations("staff.manage");
  const isOpen = cafeteria.data.is_open;
  const isEmpty = menu.data.length === 0;

  return (
    <>
      <TopBar title={<h1>{t("menu.title")}</h1>}>
        <Link href="/staff/menu/qr" className={buttonClasses("bar")}>
          <Icon name="qr" />
          {t("qr.title")}
        </Link>
        <Link href="/staff" className={buttonClasses("bar")}>
          <Icon name="back" />
          {t("back")}
        </Link>
      </TopBar>
      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-10 px-4 pt-6 pb-16">
        <section className="flex flex-wrap items-center gap-x-4 gap-y-3">
          <div className="me-auto">
            <p className="text-2xl font-bold">{isOpen ? t("open.isOpen") : t("open.isClosed")}</p>
            {isEmpty && !isOpen && <p>{t("open.firstItem")}</p>}
            <Link href={`/${own.slug}`} target="_blank" className="inline-flex min-h-11 items-center underline">
              {t("customerLink")}
            </Link>
          </div>
          <ActionForm action={setOpen} quiet>
            <input type="hidden" name="open" value={String(!isOpen)} />
            <Button type="submit" size="lg" variant={isOpen ? "secondary" : "success"} disabled={isEmpty && !isOpen}>
              {isOpen ? t("open.close") : t("open.open")}
            </Button>
          </ActionForm>
        </section>

        <MenuEditor
          cafeteriaId={own.id}
          items={menu.data}
          actions={{ add: addOwnItem, update: updateOwnItem, setAvailable: setOwnItemAvailable, remove: deleteOwnItem }}
        />

        <Workers slug={own.slug} logins={logins} />

        <section className="flex flex-col gap-3">
          <h2 className="text-xl font-bold">{t("cafeteria.settings")}</h2>
          <ActionForm action={updateOwnSettings} className="flex flex-col gap-4">
            <SettingsFields value={cafeteria.data} phoneRequired />
            <Button type="submit" className="self-start">
              {t("save")}
            </Button>
          </ActionForm>
        </section>
      </main>
    </>
  );
}
