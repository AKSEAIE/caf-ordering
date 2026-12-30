import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { PhoneOrderForm } from "@/components/staff/phone-order-form";
import { getMenu } from "@/lib/cafeteria";
import { getStaffContext } from "@/lib/staff";

export async function generateMetadata(): Promise<Metadata> {
  return { title: (await getTranslations("staff.meta"))("phoneOrder") };
}

export default async function PhoneOrderPage() {
  const { cafeteria } = await getStaffContext();
  if (!cafeteria) redirect("/staff");
  const menu = await getMenu(cafeteria.id);

  return <PhoneOrderForm menu={menu} acceptsCard={cafeteria.accepts_card} />;
}
