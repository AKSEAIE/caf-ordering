import { getLocale, getTranslations } from "next-intl/server";
import { ActionForm } from "./action-form";
import { CATEGORY_LIST_ID, MenuItemFields } from "./fields";
import { Button } from "@/components/ui/button";
import { Fold } from "@/components/ui/fold";
import { Tag } from "@/components/ui/tag";
import { formatAed } from "@/lib/format";
import type { ActionState } from "@/lib/manage/writes";
import { localized, type LocalizedText } from "@/lib/menu";

type Action = (prev: ActionState, form: FormData) => Promise<ActionState>;

export type EditableItem = {
  id: string;
  name: unknown;
  category: unknown;
  price_aed: number;
  sort_order: number;
  is_available: boolean;
};

// The whole menu as a list: open an item to edit it, or add one at the end.
export async function MenuEditor({
  cafeteriaId,
  items,
  actions,
}: {
  cafeteriaId: string;
  items: EditableItem[];
  actions: { add: Action; update: Action; setAvailable: Action; remove: Action };
}) {
  const t = await getTranslations("staff.manage");
  const locale = await getLocale();
  const categories = [...new Set(items.map((i) => (i.category as LocalizedText).en))];
  const last = items.at(-1);

  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-xl font-bold">{t("menu.title")}</h2>
      {items.length === 0 && <p>{t("menu.empty")}</p>}
      <datalist id={CATEGORY_LIST_ID}>
        {categories.map((c) => (
          <option key={c} value={c} />
        ))}
      </datalist>
      <div>
        {items.map((item) => {
          const name = localized(item.name as LocalizedText, locale);
          return (
            <Fold
              key={item.id}
              title={name}
              aside={
                <>
                  {!item.is_available && <Tag tone="look">{t("menu.soldOut")}</Tag>}
                  <span className="text-ink-soft max-sm:hidden">
                    {localized(item.category as LocalizedText, locale)}
                  </span>
                  <span className="min-w-20 text-end font-semibold tabular-nums">
                    {formatAed(item.price_aed, locale)}
                  </span>
                </>
              }
            >
              <ActionForm id={`item-${item.id}`} action={actions.update} className="flex flex-col gap-4">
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
              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" form={`item-${item.id}`}>
                  {t("save")}
                </Button>
                <ActionForm action={actions.setAvailable} quiet>
                  <input type="hidden" name="id" value={item.id} />
                  <input type="hidden" name="available" value={String(!item.is_available)} />
                  <Button type="submit" variant="secondary">
                    {item.is_available ? t("menu.markSoldOut") : t("menu.markAvailable")}
                  </Button>
                </ActionForm>
                <ActionForm
                  action={actions.remove}
                  confirm={t("menu.confirmDelete", { name })}
                  quiet
                  className="ms-auto"
                >
                  <input type="hidden" name="id" value={item.id} />
                  <Button type="submit" variant="secondary" className="text-alert">
                    {t("menu.delete")}
                  </Button>
                </ActionForm>
              </div>
            </Fold>
          );
        })}
        <Fold title={t("menu.add")} icon="plus" open={items.length === 0}>
          <ActionForm action={actions.add} resetOnSave className="flex flex-col gap-4">
            <input type="hidden" name="cafeteria_id" value={cafeteriaId} />
            {/* Menus are typed in one category at a time, so keep the last one. */}
            <MenuItemFields
              value={{
                name: { en: "" },
                category: (last?.category as LocalizedText | undefined) ?? { en: "" },
                sort_order: Math.max(0, ...items.map((i) => i.sort_order)) + 1,
              }}
            />
            <Button type="submit" className="self-start">
              {t("menu.add")}
            </Button>
          </ActionForm>
        </Fold>
      </div>
    </section>
  );
}
