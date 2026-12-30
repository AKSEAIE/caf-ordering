import "server-only";
import { redirect } from "next/navigation";
import { getStaffContext } from "@/lib/staff";

// Call first in every owner page and action. Everyone else goes to the board.
export async function requireOwner() {
  const { cafeteria, isOwner } = await getStaffContext();
  if (!cafeteria || !isOwner) redirect("/staff");
  return { cafeteria };
}
