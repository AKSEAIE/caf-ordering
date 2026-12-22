import { notFound } from "next/navigation";
import { MenuView } from "@/components/customer/menu-view";
import { getCafeteria, getMenu } from "@/lib/cafeteria";

export default async function MenuPage({ params }: PageProps<"/[slug]">) {
  const cafeteria = await getCafeteria((await params).slug);
  if (!cafeteria) notFound();
  const menu = await getMenu(cafeteria.id);

  return <MenuView slug={cafeteria.slug} isOpen={cafeteria.is_open} menu={menu} />;
}
