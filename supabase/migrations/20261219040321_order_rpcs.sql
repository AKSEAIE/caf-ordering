-- The only ways to create orders, plus the customer's read-by-token and the
-- staff caller lookup. Prices always come from menu_items, never the client.
-- Error messages are short codes the app maps to translated text.

-- '+971 50 123 4567', '00971501234567', '501234567' -> '0501234567'.
create function private.normalize_phone(p_phone text)
returns text
language plpgsql
immutable
set search_path = ''
as $$
declare
  d text := regexp_replace(coalesce(p_phone, ''), '[^0-9]', '', 'g');
begin
  d := regexp_replace(d, '^00', '');
  if d ~ '^971' then
    d := '0' || substr(d, 4);
  elsif d ~ '^5[0-9]{8}$' then
    d := '0' || d;
  end if;
  if d !~ '^0[0-9]{8,9}$' then
    raise exception 'invalid_phone' using errcode = 'P0001';
  end if;
  return d;
end;
$$;

-- Validates the cart and writes the order + lines.
-- p_items: [{"menu_item_id": "<uuid>", "qty": 2}, ...]; duplicate ids are merged.
create function private.insert_order(
  p_cafeteria_id uuid,
  p_source public.order_source,
  p_customer_id uuid,
  p_items jsonb,
  p_name text,
  p_phone text,
  p_building_flat text,
  p_lat double precision,
  p_lng double precision
)
returns public.orders
language plpgsql
security definer
set search_path = ''
as $$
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
    building_flat, lat, lng, total_aed
  )
  values (
    p_cafeteria_id, p_source, p_customer_id, nullif(trim(p_name), ''), p_phone,
    trim(p_building_flat), p_lat, p_lng, v_total
  )
  returning * into v_order;

  insert into public.order_items (order_id, menu_item_id, name, qty, unit_price_aed)
  select v_order.id, m.id, m.name, r.qty, m.price_aed
  from jsonb_to_recordset(v_req) as r(menu_item_id uuid, qty int)
  join public.menu_items m on m.id = r.menu_item_id;

  return v_order;
end;
$$;

-- Customer checkout (no login). Returns {token, short_number}.
-- Creates the customer record if the phone is new, but never overwrites an
-- existing one: phones aren't verified, so a link order must not be able to
-- change a regular's saved address.
create function public.place_order(
  p_slug text,
  p_items jsonb,
  p_name text,
  p_phone text,
  p_building_flat text,
  p_lat double precision default null,
  p_lng double precision default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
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

  insert into public.customers (cafeteria_id, phone, name, building_flat, lat, lng)
  values (v_cafe.id, v_phone, trim(p_name), trim(p_building_flat), p_lat, p_lng)
  on conflict (cafeteria_id, phone) do nothing;

  select id into v_customer_id
  from public.customers
  where cafeteria_id = v_cafe.id and phone = v_phone;

  v_order := private.insert_order(
    v_cafe.id, 'link', v_customer_id, p_items,
    p_name, v_phone, p_building_flat, p_lat, p_lng
  );

  return jsonb_build_object('token', v_order.token, 'short_number', v_order.short_number);
end;
$$;

-- Customer status page. Returns null for an unknown token.
create function public.get_order_by_token(p_token text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'short_number', o.short_number,
    'status', o.status,
    'total_aed', o.total_aed,
    'payment', o.payment,
    'building_flat', o.building_flat,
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
$$;

-- Staff phone order. Upserts the caller as a regular: a non-empty name or
-- address typed by staff replaces what was saved. Returns {id, short_number}.
create function public.create_phone_order(
  p_items jsonb,
  p_phone text,
  p_building_flat text,
  p_name text default null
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
        updated_at = now()
  returning * into v_customer;

  v_order := private.insert_order(
    v_cafeteria_id, 'phone', v_customer.id, p_items,
    v_customer.name, v_phone, v_customer.building_flat, v_customer.lat, v_customer.lng
  );

  return jsonb_build_object('id', v_order.id, 'short_number', v_order.short_number);
end;
$$;

-- Staff caller lookup: the regular's saved details, order count and last
-- order's lines. Runs as the caller, so RLS limits it to their cafeteria.
create function public.lookup_customer(p_phone text)
returns jsonb
language sql
stable
set search_path = ''
as $$
  select jsonb_build_object(
    'id', c.id,
    'name', c.name,
    'phone', c.phone,
    'building_flat', c.building_flat,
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
$$;

-- Function privileges. Postgres grants EXECUTE to PUBLIC by default.
revoke all on all functions in schema private from public, anon, authenticated;
grant execute on function private.staff_cafeteria_id() to authenticated;
grant execute on function private.normalize_phone(text) to authenticated;

revoke all on function public.place_order(text, jsonb, text, text, text, double precision, double precision) from public;
revoke all on function public.get_order_by_token(text) from public;
revoke all on function public.create_phone_order(jsonb, text, text, text) from public, anon;
revoke all on function public.lookup_customer(text) from public, anon;

grant execute on function public.place_order(text, jsonb, text, text, text, double precision, double precision) to anon, authenticated;
grant execute on function public.get_order_by_token(text) to anon, authenticated;
grant execute on function public.create_phone_order(jsonb, text, text, text) to authenticated;
grant execute on function public.lookup_customer(text) to authenticated;
