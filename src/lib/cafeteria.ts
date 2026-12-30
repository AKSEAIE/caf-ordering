import "server-only";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";
import type { MenuItem } from "@/lib/menu";

export type Cafeteria = {
  id: string;
  slug: string;
  name: string;
  logo_url: string | null;
  phone: string | null;
  delivery_minutes_min: number;
  delivery_minutes_max: number;
  is_open: boolean;
  accepts_card: boolean;
};

// cache(): the layout and the page share one query per request.
export const getCafeteria = cache(async (slug: string): Promise<Cafeteria | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("cafeterias")
    .select("id, slug, name, logo_url, phone, delivery_minutes_min, delivery_minutes_max, is_open, accepts_card")
    .eq("slug", slug)
    .maybeSingle();
  if (error) throw error;
  return data;
});

export const getMenu = cache(async (cafeteriaId: string): Promise<MenuItem[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("menu_items")
    .select("id, category, name, price_aed, photo_url, is_available")
    .eq("cafeteria_id", cafeteriaId)
    .order("sort_order")
    .order("created_at");
  if (error) throw error;
  return data as MenuItem[];
});
