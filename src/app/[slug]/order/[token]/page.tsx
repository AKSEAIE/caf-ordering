import { notFound } from "next/navigation";
import { OrderStatusView } from "@/components/customer/order-status-view";
import type { CustomerOrder } from "@/lib/orders/types";
import { createClient } from "@/lib/supabase/server";

export default async function OrderPage({ params }: PageProps<"/[slug]/order/[token]">) {
  const { slug, token } = await params;
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("get_order_by_token", { p_token: token });
  if (error) throw error;

  const order = data as CustomerOrder | null;
  if (!order || order.cafeteria.slug !== slug) notFound();

  return <OrderStatusView token={token} initial={order} />;
}
