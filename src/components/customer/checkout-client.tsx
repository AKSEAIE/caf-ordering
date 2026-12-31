"use client";

import dynamic from "next/dynamic";
import type { MenuItem } from "@/lib/menu";

// The form reads the cart and saved details from localStorage, so it only
// renders in the browser (no server HTML to mismatch).
const CheckoutForm = dynamic(() => import("./checkout-form").then((m) => m.CheckoutForm), {
  ssr: false,
});

export function CheckoutClient(props: { slug: string; menu: MenuItem[]; acceptsCard: boolean; isOpen: boolean }) {
  return <CheckoutForm {...props} />;
}
