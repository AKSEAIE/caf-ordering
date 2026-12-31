-- Who can see and change what: anonymous customers, staff of cafeteria A,
-- and a signed-in user who is not staff anywhere.
begin;
select plan(34);

-- Fixtures (as postgres) ------------------------------------------------------
insert into public.cafeterias (id, slug, name, is_open) values
  ('11111111-1111-4111-8111-111111111111', 't-a', 'Test A', true),
  ('22222222-2222-4222-8222-222222222222', 't-b', 'Test B', true),
  ('33333333-3333-4333-8333-333333333333', 't-c', 'Test C (closed)', false);
insert into public.menu_items (id, cafeteria_id, category, name, price_aed, is_available) values
  ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '{"en":"Tea"}', '{"en":"Chai"}', 2, true),
  ('aaaaaaaa-0000-4000-8000-000000000002', '11111111-1111-4111-8111-111111111111', '{"en":"Tea"}', '{"en":"Sold out"}', 5, false),
  ('bbbbbbbb-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', '{"en":"Tea"}', '{"en":"Chai"}', 3, true),
  ('cccccccc-0000-4000-8000-000000000001', '33333333-3333-4333-8333-333333333333', '{"en":"Tea"}', '{"en":"Chai"}', 3, true);

insert into auth.users (id, email) values
  ('a0000000-0000-4000-8000-0000000000aa', 'staff-a@test.local'),
  ('b0000000-0000-4000-8000-0000000000bb', 'staff-b@test.local'),
  ('c0000000-0000-4000-8000-0000000000cc', 'stranger@test.local');
insert into public.staff_users (user_id, cafeteria_id) values
  ('a0000000-0000-4000-8000-0000000000aa', '11111111-1111-4111-8111-111111111111'),
  ('b0000000-0000-4000-8000-0000000000bb', '22222222-2222-4222-8222-222222222222');

-- A regular of cafeteria A, with a saved address.
insert into public.customers (cafeteria_id, phone, name, building_flat)
values ('11111111-1111-4111-8111-111111111111', '0501111111', 'Regular', 'Old address');

-- One order in B.
select public.place_order('t-b', '[{"menu_item_id":"bbbbbbbb-0000-4000-8000-000000000001","qty":1}]',
  'Bea', '0502222222', 'B building');

-- Anonymous customer ----------------------------------------------------------
set local role anon;
select set_config('request.jwt.claims', '{"role":"anon"}', true);

select is((select count(*)::int from public.cafeterias where slug in ('t-a', 't-b')), 2,
  'anon reads cafeterias');
select is((select count(*)::int from public.menu_items
           where cafeteria_id = '11111111-1111-4111-8111-111111111111'), 2,
  'anon reads the menu');

select set_config('test.token',
  public.place_order('t-a',
    '[{"menu_item_id":"aaaaaaaa-0000-4000-8000-000000000001","qty":3}]',
    'New Name', '+971 50 111 1111', 'New address', 25.2, 55.3) ->> 'token',
  true);

select is(public.get_order_by_token(current_setting('test.token')) ->> 'status', 'new',
  'customer reads their order by token');
select is(public.get_order_by_token(current_setting('test.token')) ->> 'total_aed', '6.00',
  'order total is priced by the server');
select is(public.get_order_by_token('not-a-real-token'), null,
  'unknown token returns nothing');

select throws_ok('select 1 from public.orders', '42501', null, 'anon cannot read orders');
select throws_ok('select 1 from public.order_items', '42501', null, 'anon cannot read order items');
select throws_ok('select 1 from public.customers', '42501', null, 'anon cannot read customers');

select throws_ok($$ update public.orders set status = 'accepted' $$, '42501', null,
  'anon cannot update orders');
select throws_ok(
  $$ insert into public.orders (cafeteria_id, source, customer_phone, building_flat, total_aed)
     values ('11111111-1111-4111-8111-111111111111', 'link', '0500000000', 'x', 0) $$,
  '42501', null, 'anon cannot insert orders directly');

select throws_ok(
  $$ select public.place_order('t-a', '[{"menu_item_id":"bbbbbbbb-0000-4000-8000-000000000001","qty":1}]',
       'X', '0503333333', 'Somewhere') $$,
  'P0001', 'invalid_items', 'cannot order another cafeteria''s item');
select throws_ok(
  $$ select public.place_order('t-a', '[{"menu_item_id":"aaaaaaaa-0000-4000-8000-000000000002","qty":1}]',
       'X', '0503333333', 'Somewhere') $$,
  'P0001', 'invalid_items', 'cannot order an unavailable item');
select throws_ok(
  $$ select public.place_order('t-c', '[{"menu_item_id":"cccccccc-0000-4000-8000-000000000001","qty":1}]',
       'X', '0503333333', 'Somewhere') $$,
  'P0001', 'cafeteria_closed', 'cannot order from a closed cafeteria');
select throws_ok(
  $$ select public.place_order('t-a', '[{"menu_item_id":"aaaaaaaa-0000-4000-8000-000000000001","qty":1}]',
       'X', '12345', 'Somewhere') $$,
  'P0001', 'invalid_phone', 'rejects an invalid phone');

select throws_ok(
  $$ select public.create_phone_order('[]', '0501111111', 'x') $$,
  '42501', null, 'anon cannot create phone orders');
select throws_ok($$ select public.lookup_customer('0501111111') $$, '42501', null,
  'anon cannot look up customers');

-- Staff of cafeteria A --------------------------------------------------------
reset role;
set local role authenticated;
select set_config('request.jwt.claims',
  '{"sub":"a0000000-0000-4000-8000-0000000000aa","role":"authenticated"}', true);

select is((select count(*)::int from public.orders
           where cafeteria_id = '22222222-2222-4222-8222-222222222222'), 0,
  'staff A cannot see cafeteria B''s orders');
select is((select count(*)::int from public.orders), 1,
  'staff A sees their own order');
select is((select count(*)::int from public.staff_users), 1,
  'staff A sees only their own staff row');

select lives_ok(
  $$ update public.orders set status = 'accepted'
     where cafeteria_id = '11111111-1111-4111-8111-111111111111' $$,
  'staff A can accept their order');
-- Silently matches no rows under RLS; checked as postgres below.
update public.orders set status = 'rejected'
  where cafeteria_id = '22222222-2222-4222-8222-222222222222';

select throws_ok($$ update public.orders set total_aed = 0 $$, '42501', null,
  'staff can change status only, not other columns');

-- Only owners edit menus and settings (owner_menu_test.sql). For other staff
-- the edits match no rows.
select is_empty($$ update public.menu_items set price_aed = 0 returning id $$,
  'staff cannot edit menu prices');
select is_empty($$ update public.menu_items set is_available = false returning id $$,
  'staff cannot mark items sold out directly');
select throws_ok(
  $$ insert into public.menu_items (cafeteria_id, category, name, price_aed)
     values ('11111111-1111-4111-8111-111111111111', '{"en":"X"}', '{"en":"X"}', 1) $$,
  '42501', null, 'staff cannot add menu items');
select is_empty($$ delete from public.menu_items returning id $$,
  'staff cannot delete menu items');
select is_empty($$ update public.cafeterias set is_open = false returning id $$,
  'staff cannot change cafeteria settings');
select throws_ok(
  $$ insert into public.staff_users (user_id, cafeteria_id)
     values ('a0000000-0000-4000-8000-0000000000aa', '22222222-2222-4222-8222-222222222222') $$,
  '42501', null, 'staff cannot link themselves to another cafeteria');

select is(public.lookup_customer('0501111111') ->> 'building_flat', 'Old address',
  'a link order did not overwrite the regular''s saved address');

select is(
  (public.create_phone_order('[{"menu_item_id":"aaaaaaaa-0000-4000-8000-000000000001","qty":2}]',
     '050 111 1111', 'Phone address') ->> 'short_number')::int,
  2, 'staff A can enter a phone order');

select is(public.lookup_customer('0501111111') ->> 'building_flat', 'Phone address',
  'phone order updates the regular''s address');
select is((public.lookup_customer('0501111111') ->> 'order_count')::int, 2,
  'lookup counts the regular''s orders');
select is(public.lookup_customer('0502222222'), null,
  'staff A cannot look up cafeteria B''s customer');

-- Signed in, but not staff ----------------------------------------------------
select set_config('request.jwt.claims',
  '{"sub":"c0000000-0000-4000-8000-0000000000cc","role":"authenticated"}', true);

select throws_ok(
  $$ select public.create_phone_order('[{"menu_item_id":"aaaaaaaa-0000-4000-8000-000000000001","qty":1}]',
       '0504444444', 'x') $$,
  '42501', 'not_staff', 'non-staff user cannot create phone orders');

-- Back to postgres to check the effects ---------------------------------------
reset role;

select is(
  (select status::text from public.orders
   where cafeteria_id = '22222222-2222-4222-8222-222222222222'),
  'new', 'staff A''s update did not touch cafeteria B''s order');

select * from finish();
rollback;
