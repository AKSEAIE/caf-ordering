-- A phone order to a new address was sent out with the pin of the old one.
create or replace function public.create_phone_order(
  p_items jsonb,
  p_phone text,
  p_building_flat text,
  p_name text default null,
  p_payment text default 'cash'
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cafeteria_id uuid := private.staff_cafeteria_id();
  v_phone text;
  v_customer public.customers;
  v_order public.orders;
begin
  if v_cafeteria_id is null then
    raise exception 'not_staff' using errcode = '42501';
  end if;

  v_phone := private.normalize_phone(p_phone);

  insert into public.customers as c (cafeteria_id, phone, name, building_flat)
  values (v_cafeteria_id, v_phone, nullif(trim(p_name), ''), nullif(trim(p_building_flat), ''))
  on conflict (cafeteria_id, phone) do update
    set name = coalesce(excluded.name, c.name),
        building_flat = coalesce(excluded.building_flat, c.building_flat),
        -- The saved pin belongs to the saved address: a new address drops it.
        lat = case when lower(coalesce(excluded.building_flat, c.building_flat)) = lower(c.building_flat) then c.lat end,
        lng = case when lower(coalesce(excluded.building_flat, c.building_flat)) = lower(c.building_flat) then c.lng end,
        updated_at = now()
  returning * into v_customer;

  v_order := private.insert_order(
    v_cafeteria_id, 'phone', v_customer.id, p_items,
    v_customer.name, v_phone, v_customer.building_flat, v_customer.lat, v_customer.lng,
    p_payment
  );

  return jsonb_build_object('id', v_order.id, 'short_number', v_order.short_number);
end;
$$;
