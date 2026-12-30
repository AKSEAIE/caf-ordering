import type { ReactNode } from "react";
import { getTranslations } from "next-intl/server";
import { signOut } from "../actions";
import { ShiftProvider } from "@/components/staff/shift-provider";
import { Button } from "@/components/ui/button";
import { ACTIVE_STATUSES, BOARD_SELECT, type BoardOrder } from "@/lib/orders/board";
import { getStaffContext } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";

// Shared by the board and the phone-order screen: loads the cafeteria's
// active orders once and keeps them live across both.
export default async function ShiftLayout({ children }: { children: ReactNode }) {
  const { cafeteria } = await getStaffContext();

  if (!cafeteria) {
    const t = await getTranslations("staff");
    return (
      <main className="mx-auto flex w-full max-w-sm flex-col items-start gap-4 px-4 pt-[12vh]">
        <p className="text-lg">{t("notLinked")}</p>
        <form action={signOut}>
          <Button type="submit" variant="secondary">
            {t("signOut")}
          </Button>
        </form>
      </main>
    );
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(BOARD_SELECT)
    .eq("cafeteria_id", cafeteria.id)
    .in("status", ACTIVE_STATUSES)
    .order("created_at");
  if (error) throw error;

  return (
    <ShiftProvider cafeteria={{ id: cafeteria.id, name: cafeteria.name }} initialOrders={data as BoardOrder[]}>
      {children}
    </ShiftProvider>
  );
}
