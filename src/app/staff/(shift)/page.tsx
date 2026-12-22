import type { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import { Board } from "@/components/staff/board";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.meta"))("counter") };
}

export default function StaffBoardPage() {
  return <Board />;
}
