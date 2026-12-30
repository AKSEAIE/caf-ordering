import type { ReactNode } from "react";
import { redirect } from "next/navigation";
import { ShiftProvider } from "@/components/staff/shift-provider";
import { ACTIVE_STATUSES, BOARD_SELECT, type BoardOrder } from "@/lib/orders/board";
import { getStaffContext } from "@/lib/staff";
import { createClient } from "@/lib/supabase/server";

// Shared by the board and the phone-order screen: loads the cafeteria's
// active orders once and keeps them live across both.
export default async function ShiftLayout({ children }: { children: ReactNode }) {
  const { cafeteria, isOwner } = await getStaffContext();

  if (!cafeteria) redirect("/staff/setup");

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("orders")
    .select(BOARD_SELECT)
    .eq("cafeteria_id", cafeteria.id)
    .in("status", ACTIVE_STATUSES)
    .order("created_at");
  if (error) throw error;

  return (
    <ShiftProvider
      cafeteria={{ id: cafeteria.id, name: cafeteria.name, isOpen: cafeteria.is_open, isOwner }}
      initialOrders={data as BoardOrder[]}
    >
      {children}
    </ShiftProvider>
  );
}
