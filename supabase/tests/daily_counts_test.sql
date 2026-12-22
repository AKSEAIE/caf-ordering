-- Pilot counts: per-day link vs phone, rejected apart, admin only.
begin;
select plan(7);

insert into public.cafeterias (id, slug, name) values
  ('33333333-3333-4333-8333-333333333333', 'count-test', 'Count test');
insert into public.menu_items (id, cafeteria_id, category, name, price_aed) values
  ('cccccccc-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333',
   '{"en":"Drinks"}', '{"en":"Tea"}', 1);

-- Today: 2 link (one later rejected), 1 phone.
select public.place_order('count-test', '[{"menu_item_id":"cccccccc-0000-4000-8000-000000000001","qty":1}]',
  'A', '0501000001', 'Flat 1', null, null);
select public.place_order('count-test', '[{"menu_item_id":"cccccccc-0000-4000-8000-000000000001","qty":1}]',
  'B', '0501000002', 'Flat 2', null, null);
insert into public.orders (cafeteria_id, source, customer_name, customer_phone, building_flat, total_aed)
  values ('33333333-3333-4333-8333-333333333333', 'phone', 'C', '0501000003', 'Flat 3', 1);
update public.orders set status = 'rejected'
  where cafeteria_id = '33333333-3333-4333-8333-333333333333' and customer_name = 'B';
-- One link order 3 days ago (moved back by hand; the insert trigger stamps today).
insert into public.orders (cafeteria_id, source, customer_name, customer_phone, building_flat, total_aed)
  values ('33333333-3333-4333-8333-333333333333', 'link', 'D', '0501000004', 'Flat 4', 1);
update public.orders set order_date = private.dubai_today() - 3 where customer_name = 'D'
  and cafeteria_id = '33333333-3333-4333-8333-333333333333';

select results_eq(
  $$ select link, phone, rejected from public.daily_order_counts('33333333-3333-4333-8333-333333333333')
     where order_date = private.dubai_today() $$,
  $$ values (1, 1, 1) $$,
  'today: rejected counted apart from link and phone');
select results_eq(
  $$ select order_date from public.daily_order_counts('33333333-3333-4333-8333-333333333333') $$,
  $$ values (private.dubai_today()), (private.dubai_today() - 3) $$,
  'one row per day with orders, newest first');
select is(
  (select count(*)::int from public.daily_order_counts('33333333-3333-4333-8333-333333333333', 2)),
  1, 'p_days limits how far back it looks');
select is(
  (select count(*)::int from public.daily_order_counts('00000000-0000-4000-8000-0000000000ff')),
  0, 'unknown cafeteria: no rows');

-- The role admin pages use (secret key).
set local role service_role;
select is(
  (select link from public.daily_order_counts('33333333-3333-4333-8333-333333333333')
   where order_date = (now() at time zone 'Asia/Dubai')::date),
  1, 'service_role (admin pages) can read the counts');
reset role;

set local role anon;
select throws_ok($$ select * from public.daily_order_counts('33333333-3333-4333-8333-333333333333') $$,
  '42501', null, 'anon cannot read the counts');
set local role authenticated;
select throws_ok($$ select * from public.daily_order_counts('33333333-3333-4333-8333-333333333333') $$,
  '42501', null, 'signed-in staff cannot read the counts');

select * from finish();
rollback;
