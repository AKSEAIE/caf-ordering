import { notFound } from "next/navigation";
import { CheckoutClient } from "@/components/customer/checkout-client";
import { getCafeteria, getMenu } from "@/lib/cafeteria";

export default async function CheckoutPage({ params }: PageProps<"/[slug]/checkout">) {
  const cafeteria = await getCafeteria((await params).slug);
  if (!cafeteria) notFound();
  const menu = await getMenu(cafeteria.id);

  return (
    <CheckoutClient
      slug={cafeteria.slug}
      menu={menu}
      acceptsCard={cafeteria.accepts_card}
      isOpen={cafeteria.is_open}
    />
  );
}
