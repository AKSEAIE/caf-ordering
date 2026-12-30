"use client";

import { useTranslations } from "next-intl";
import { useActionState } from "react";
import { closeDay, type CloseDayState } from "@/app/staff/(shift)/records/actions";
import { Button } from "@/components/ui/button";

const INITIAL: CloseDayState = { error: null };

export function CloseDay({ day, again }: { day: string; again: boolean }) {
  const t = useTranslations("staff.records");
  const [state, action, pending] = useActionState(closeDay, INITIAL);
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="day" value={day} />
      <Button type="submit" size="lg" variant="success" disabled={pending}>
        ✓ {again ? t("closeAgain") : t("close")}
      </Button>
      {state.error && (
        <p role="alert" className="text-sm text-red-700">
          {t(`errors.${state.error}`)}
        </p>
      )}
    </form>
  );
}
