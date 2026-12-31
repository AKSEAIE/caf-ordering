-- Hardening. Orders come from strangers with no login, straight to the API if
-- they like, so the limits have to be here and not only in the pages.

-- Row level security already hid these rows from visitors; now the tables are
-- closed to them as well.
revoke select on public.customers, public.orders, public.order_items, public.staff_users from anon;

-- Typed text on one line, without invisible characters. Some of those flip the
-- reading direction, which can make an address read as a different one. The
-- joiners Hindi and Malayalam need (U+200C, U+200D) stay.
create function private.clean_text(p_text text)
returns text
language sql
immutable
set search_path = ''
as $$
  select trim(regexp_replace(
    regexp_replace(p_text, U&'[\0001-\001F\007F-\009F\2028\2029]+', ' ', 'g'),
    U&'[\200B\202A-\202E\2060-\2069\FEFF]', '', 'g'
  ))
$$;

-- Refused by name before the table's own checks: those put the whole row, with
-- the customer's phone and address, in the error and the server's log.
create function private.check_details(p_name text, p_building_flat text, p_area text, p_lat double precision, p_lng double precision)
returns void
language plpgsql
immutable
set search_path = ''
as $$
begin
  if length(p_name) > 80 or length(p_building_flat) > 120 or length(p_area) > 120
    or p_lat not between -90 and 90 or p_lng not between -180 and 180
  then
    raise exception 'invalid_details' using errcode = 'P0001';
  end if;
end;
$$;

create function private.customers_clean()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.name := nullif(private.clean_text(new.name), '');
  new.building_flat := nullif(private.clean_text(new.building_flat), '');
  new.area := nullif(private.clean_text(new.area), '');
  perform private.check_details(new.name, new.building_flat, new.area, new.lat, new.lng);
  return new;
end;
$$;

create trigger customers_clean
  before insert or update on public.customers
  for each row execute function private.customers_clean();

create function private.cafeterias_clean()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.name := private.clean_text(new.name);
  return new;
end;
$$;

create trigger cafeterias_clean
  before insert or update of name on public.cafeterias
  for each row execute function private.cafeterias_clean();

-- As before, plus clean text and a limit on link orders. The limits are far
-- above a busy cafeteria: they stop a script from burying the counter.
create or replace function private.orders_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status <> 'new' then
    raise exception 'order must start as new' using errcode = 'check_violation';
  end if;

  new.customer_name := nullif(private.clean_text(new.customer_name), '');
  new.building_flat := private.clean_text(new.building_flat);
  new.area := nullif(private.clean_text(new.area), '');
  if new.building_flat = '' then
    raise exception 'missing_address' using errcode = 'P0001';
  end if;
  perform private.check_details(new.customer_name, new.building_flat, new.area, new.lat, new.lng);

  new.order_date := private.dubai_today();

  -- Also makes orders for one cafeteria wait for each other, so many at once
  -- can't slip past the limits below.
  insert into private.order_counters as c (cafeteria_id, order_date, last_number)
  values (new.cafeteria_id, new.order_date, 1)
  on conflict (cafeteria_id, order_date)
    do update set last_number = c.last_number + 1
  returning c.last_number into new.short_number;

  if new.source = 'link' and (
    -- waiting for an answer: 5 from one phone, 100 in all
    (select count(*) >= 100 or count(*) filter (where o.customer_phone = new.customer_phone) >= 5
     from public.orders o
     where o.cafeteria_id = new.cafeteria_id and o.status = 'new' and o.source = 'link')
    -- 20 a minute
    or (select count(*) >= 20 from public.orders o
        where o.cafeteria_id = new.cafeteria_id and o.source = 'link'
          and o.created_at > now() - interval '1 minute')
  ) then
    raise exception 'too_many_orders' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function private.clean_text(text) from public, anon, authenticated;
revoke all on function private.check_details(text, text, text, double precision, double precision) from public, anon, authenticated;
revoke all on function private.customers_clean() from public, anon, authenticated;
revoke all on function private.cafeterias_clean() from public, anon, authenticated;
