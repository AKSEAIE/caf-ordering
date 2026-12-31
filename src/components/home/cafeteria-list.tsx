"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Tag } from "@/components/ui/tag";
import { initials } from "@/lib/initials";
import { storageKeys, writeStored } from "@/lib/local-store";
import { removeCafeteria, type SavedCafeteria } from "@/lib/my-cafeterias";
import type { LiveCafeteria } from "./use-home-data";

export function CafeteriaList({
  saved,
  live,
}: {
  saved: readonly SavedCafeteria[];
  live: Map<string, LiveCafeteria> | null;
}) {
  const t = useTranslations("customer.home");
  const [editing, setEditing] = useState(false);

  return (
    <div>
      <ul className="divide-y divide-line border-b border-line">
        {saved.map((c) => {
          const now = live?.get(c.slug);
          const name = now?.name ?? c.name;
          const gone = live !== null && !now;
          return (
            <li key={c.slug} className="flex items-center gap-3">
              {gone ? (
                <div className="flex min-h-18 min-w-0 flex-1 flex-wrap items-center gap-x-3 gap-y-1 py-3">
                  <Badge name={name} lit={false} />
                  <span className="text-xl text-ink-soft">{name}</span>
                  <Tag tone="off">{t("notFound")}</Tag>
                </div>
              ) : (
                <Link
                  href={`/${c.slug}`}
                  className="flex min-h-18 min-w-0 flex-1 items-center gap-3 py-3 hover:bg-wash active:bg-line"
                >
                  <Badge name={name} lit={now?.is_open !== false} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-xl">{name}</span>
                    <OpenState cafeteria={now} />
                  </span>
                  {!editing && <Icon name="next" />}
                </Link>
              )}
              {editing && (
                <Button
                  variant="secondary"
                  aria-label={t("removeName", { name })}
                  onClick={() => writeStored(storageKeys.cafeterias, removeCafeteria(saved, c.slug))}
                >
                  {t("remove")}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
      <button type="button" onClick={() => setEditing(!editing)} className="min-h-11 underline">
        {editing ? t("done") : t("edit")}
      </button>
    </div>
  );
}

// Its initials, lit up like a shop sign while it's open.
function Badge({ name, lit }: { name: string; lit: boolean }) {
  return (
    <span
      aria-hidden
      className={`flex size-12 shrink-0 items-center justify-center rounded text-lg ${
        lit ? "bg-awning" : "bg-wash text-ink-soft"
      }`}
    >
      {initials(name)}
    </span>
  );
}

// Holds its line while loading, so the list doesn't jump.
function OpenState({ cafeteria }: { cafeteria: LiveCafeteria | undefined }) {
  const t = useTranslations("customer.header");
  if (!cafeteria) return <span className="block">&nbsp;</span>;
  if (!cafeteria.is_open) return <Tag tone="off">{t("closed")}</Tag>;
  return (
    <span className="block text-ink-soft">
      {t("open", { min: cafeteria.delivery_minutes_min, max: cafeteria.delivery_minutes_max })}
    </span>
  );
}
