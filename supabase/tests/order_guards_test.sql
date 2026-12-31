-- What a stranger can send: odd text, oversized text and too many orders.
begin;
select plan(11);

insert into public.cafeterias (id, slug, name) values
  ('acacacac-acac-4cac-8cac-acacacacacac', 'guard-a', U&'Al\202E Noor' || chr(10) || 'Cafe');
insert into public.menu_items (id, cafeteria_id, category, name, price_aed) values
  ('acacacac-0000-4000-8000-000000000001', 'acacacac-acac-4cac-8cac-acacacacacac', '{"en":"X"}', '{"en":"Tea"}', 1);
create function pg_temp.send(p_phone text, p_name text default 'A', p_flat text default 'Flat 1', p_lat double precision default null)
returns jsonb language sql as $$
  select public.place_order('guard-a', '[{"menu_item_id":"acacacac-0000-4000-8000-000000000001","qty":1}]',
    p_name, p_phone, p_flat, p_lat, p_lat)
$$;

select is((select name from public.cafeterias where slug = 'guard-a'), 'Al Noor Cafe', 'cafeteria names are cleaned');

set local role anon;
select throws_ok('select 1 from public.' || t, '42501', null, 'visitors cannot open ' || t)
from unnest(array['customers', 'orders', 'order_items', 'staff_users']) t;

select throws_ok($$ select pg_temp.send('0501000001', 'A', repeat('x', 121)) $$, 'P0001', 'invalid_details',
  'a long address is refused without repeating it');
select throws_ok($$ select pg_temp.send('0501000001', 'A', 'Flat 1', 999) $$, 'P0001', 'invalid_details', 'so is an impossible pin');
select throws_ok($$ select pg_temp.send('0501000001', 'A', U&'\202E\200B') $$, 'P0001', 'missing_address',
  'an address of invisible characters is no address');

select pg_temp.send('0501000001', U&'Al\202Ei' || chr(10) || U&'\0D15\0D4D\200D');
reset role;
select is((select customer_name from public.orders where cafeteria_id = 'acacacac-acac-4cac-8cac-acacacacacac'),
  U&'Ali \0D15\0D4D\200D', 'direction tricks and new lines go, Malayalam joiners stay');

set local role anon;
select pg_temp.send('0501000001') from generate_series(1, 4);
select throws_ok($$ select pg_temp.send('0501000001') $$, 'P0001', 'too_many_orders', 'five waiting orders from one phone');
select pg_temp.send('05020000' || lpad(i::text, 2, '0')) from generate_series(1, 15) i;
select throws_ok($$ select pg_temp.send('0503000000') $$, 'P0001', 'too_many_orders', 'twenty orders in a minute');

select * from finish();
rollback;
