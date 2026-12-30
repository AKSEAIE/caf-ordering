-- Area / street, so an address without a map pin can still be found on a map.
-- Optional here: older orders have none, and staff may skip it on the phone.
alter table public.orders add column area text check (length(area) between 1 and 120);
alter table public.customers add column area text check (length(area) between 1 and 120);

-- Is a phoned-in address the one we already have saved?
create function private.same_place(saved public.customers, given public.customers)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select lower(coalesce(given.building_flat, saved.building_flat)) = lower(saved.building_flat)
     and lower(coalesce(given.area, saved.area, '')) = lower(coalesce(saved.area, given.area, ''))
$$;
revoke all on function private.same_place(public.customers, public.customers) from public, anon, authenticated;

-- New parameter, so these are replaced rather than overloaded.
drop function public.place_order(text, jsonb, text, text, text, double precision, double precision, text);
drop function public.create_phone_order(jsonb, text, text, text, text);
drop function private.insert_order(uuid, public.order_source, uuid, jsonb, text, text, text, double precision, double precision, text);

CREATE OR REPLACE FUNCTION private.insert_order(p_cafeteria_id uuid, p_source order_source, p_customer_id uuid, p_items jsonb, p_name text, p_phone text, p_building_flat text, p_lat double precision, p_lng double precision, p_payment text, p_area text)
 RETURNS orders
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_req jsonb;
  v_lines int;
  v_valid int;
  v_total numeric(8, 2);
  v_order public.orders;
begin
  if p_items is null or jsonb_typeof(p_items) <> 'array' or jsonb_array_length(p_items) = 0 then
    raise exception 'empty_cart' using errcode = 'P0001';
  end if;
  if coalesce(trim(p_building_flat), '') = '' then
    raise exception 'missing_address' using errcode = 'P0001';
  end if;

  if p_payment is null or p_payment not in ('cash', 'card') then
    raise exception 'invalid_payment' using errcode = 'P0001';
  end if;
  if p_payment = 'card' and not exists (
    select 1 from public.cafeterias c where c.id = p_cafeteria_id and c.accepts_card
  ) then
    raise exception 'card_unavailable' using errcode = 'P0001';
  end if;

  -- Merge duplicate lines.
  select jsonb_agg(jsonb_build_object('menu_item_id', menu_item_id, 'qty', qty))
    into v_req
  from (
    select (e ->> 'menu_item_id')::uuid as menu_item_id, sum((e ->> 'qty')::int)::int as qty
    from jsonb_array_elements(p_items) e
    group by 1
  ) s;

  select count(*),
         count(m.id) filter (
           where m.cafeteria_id = p_cafeteria_id and m.is_available and r.qty between 1 and 20
         ),
         sum(r.qty * m.price_aed)
    into v_lines, v_valid, v_total
  from jsonb_to_recordset(v_req) as r(menu_item_id uuid, qty int)
  left join public.menu_items m on m.id = r.menu_item_id;

  if v_valid <> v_lines then
    raise exception 'invalid_items' using errcode = 'P0001';
  end if;

  insert into public.orders (
    cafeteria_id, source, customer_id, customer_name, customer_phone,
    building_flat, area, lat, lng, total_aed, payment
  )
  values (
    p_cafeteria_id, p_source, p_customer_id, nullif(trim(p_name), ''), p_phone,
    trim(p_building_flat), nullif(trim(p_area), ''), p_lat, p_lng, v_total, p_payment
  )
  returning * into v_order;

  insert into public.order_items (order_id, menu_item_id, name, qty, unit_price_aed)
  select v_order.id, m.id, m.name, r.qty, m.price_aed
  from jsonb_to_recordset(v_req) as r(menu_item_id uuid, qty int)
  join public.menu_items m on m.id = r.menu_item_id;

  return v_order;
end;
$function$;

CREATE OR REPLACE FUNCTION public.place_order(p_slug text, p_items jsonb, p_name text, p_phone text, p_building_flat text, p_lat double precision DEFAULT NULL::double precision, p_lng double precision DEFAULT NULL::double precision, p_payment text DEFAULT 'cash'::text, p_area text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare
  v_cafe public.cafeterias;
  v_phone text;
  v_customer_id uuid;
  v_order public.orders;
begin
  select * into v_cafe from public.cafeterias where slug = p_slug;
  if not found then
    raise exception 'cafeteria_not_found' using errcode = 'P0001';
  end if;
  if not v_cafe.is_open then
    raise exception 'cafeteria_closed' using errcode = 'P0001';
  end if;
  if coalesce(trim(p_name), '') = '' or length(trim(p_name)) > 80 then
    raise exception 'invalid_name' using errcode = 'P0001';
  end if;

  v_phone := private.normalize_phone(p_phone);

  insert into public.customers (cafeteria_id, phone, name, building_flat, area, lat, lng)
  values (v_cafe.id, v_phone, trim(p_name), trim(p_building_flat), nullif(trim(p_area), ''), p_lat, p_lng)
  on conflict (cafeteria_id, phone) do nothing;

  select id into v_customer_id
  from public.customers
  where cafeteria_id = v_cafe.id and phone = v_phone;

  v_order := private.insert_order(
    v_cafe.id, 'link', v_customer_id, p_items,
    p_name, v_phone, p_building_flat, p_lat, p_lng, p_payment, p_area
  );

  return jsonb_build_object('token', v_order.token, 'short_number', v_order.short_number);
end;
$function$;

CREATE OR REPLACE FUNCTION public.create_phone_order(p_items jsonb, p_phone text, p_building_flat text, p_name text DEFAULT NULL::text, p_payment text DEFAULT 'cash'::text, p_area text DEFAULT NULL::text)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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

  insert into public.customers as c (cafeteria_id, phone, name, building_flat, area)
  values (v_cafeteria_id, v_phone, nullif(trim(p_name), ''), nullif(trim(p_building_flat), ''), nullif(trim(p_area), ''))
  on conflict (cafeteria_id, phone) do update
    set name = coalesce(excluded.name, c.name),
        building_flat = coalesce(excluded.building_flat, c.building_flat),
        -- The saved area and pin belong to the saved address: a new building
        -- drops both, and a new area drops the pin.
        area = coalesce(excluded.area, case when lower(excluded.building_flat) = lower(c.building_flat) then c.area end),
        lat = case when private.same_place(c, excluded) then c.lat end,
        lng = case when private.same_place(c, excluded) then c.lng end,
        updated_at = now()
  returning * into v_customer;

  v_order := private.insert_order(
    v_cafeteria_id, 'phone', v_customer.id, p_items,
    v_customer.name, v_phone, v_customer.building_flat, v_customer.lat, v_customer.lng,
    p_payment, v_customer.area
  );

  return jsonb_build_object('id', v_order.id, 'short_number', v_order.short_number);
end;
$function$;

CREATE OR REPLACE FUNCTION public.get_order_by_token(p_token text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'short_number', o.short_number,
    'status', o.status,
    'total_aed', o.total_aed,
    'payment', o.payment,
    'building_flat', o.building_flat,
    'area', o.area,
    'created_at', o.created_at,
    'accepted_at', o.accepted_at,
    'rejected_at', o.rejected_at,
    'out_for_delivery_at', o.out_for_delivery_at,
    'delivered_at', o.delivered_at,
    'cafeteria', jsonb_build_object(
      'slug', c.slug, 'name', c.name, 'phone', c.phone, 'logo_url', c.logo_url
    ),
    'items', (
      select coalesce(
        jsonb_agg(
          jsonb_build_object('name', i.name, 'qty', i.qty, 'unit_price_aed', i.unit_price_aed)
          order by i.id
        ),
        '[]'::jsonb
      )
      from public.order_items i
      where i.order_id = o.id
    )
  )
  from public.orders o
  join public.cafeterias c on c.id = o.cafeteria_id
  where o.token = p_token
$function$;

CREATE OR REPLACE FUNCTION public.lookup_customer(p_phone text)
 RETURNS jsonb
 LANGUAGE sql
 STABLE
 SET search_path TO ''
AS $function$
  select jsonb_build_object(
    'id', c.id,
    'name', c.name,
    'phone', c.phone,
    'building_flat', c.building_flat,
    'area', c.area,
    'order_count', (select count(*) from public.orders o where o.customer_id = c.id),
    'last_order_items', (
      select coalesce(
        jsonb_agg(jsonb_build_object('menu_item_id', i.menu_item_id, 'name', i.name, 'qty', i.qty)),
        '[]'::jsonb
      )
      from public.order_items i
      where i.order_id = (
        select o.id from public.orders o
        where o.customer_id = c.id
        order by o.created_at desc
        limit 1
      )
    )
  )
  from public.customers c
  where c.phone = private.normalize_phone(p_phone)
$function$;

revoke all on function private.insert_order(uuid, public.order_source, uuid, jsonb, text, text, text, double precision, double precision, text, text) from public, anon, authenticated;
revoke all on function public.place_order(text, jsonb, text, text, text, double precision, double precision, text, text) from public;
revoke all on function public.create_phone_order(jsonb, text, text, text, text, text) from public, anon;
grant execute on function public.place_order(text, jsonb, text, text, text, double precision, double precision, text, text) to anon, authenticated;
grant execute on function public.create_phone_order(jsonb, text, text, text, text, text) to authenticated;
