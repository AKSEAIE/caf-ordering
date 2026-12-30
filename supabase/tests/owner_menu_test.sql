-- Owners edit their own menu and settings, and nobody else's.
begin;
select plan(20);

insert into public.cafeterias (id, slug, name) values
  ('88888888-8888-4888-8888-888888888888', 'own-a', 'Owner A'),
  ('99999999-9999-4999-8999-999999999999', 'own-b', 'Owner B');
insert into auth.users (id, email) values
  ('e0000000-0000-4000-8000-0000000000aa', 'own-a@test.test'),
  ('e0000000-0000-4000-8000-0000000000ab', 'staff-a@test.test');
insert into public.staff_users (user_id, cafeteria_id, role) values
  ('e0000000-0000-4000-8000-0000000000aa', '88888888-8888-4888-8888-888888888888', 'owner'),
  ('e0000000-0000-4000-8000-0000000000ab', '88888888-8888-4888-8888-888888888888', 'staff');
insert into public.menu_items (id, cafeteria_id, name, category, price_aed) values
  ('88888888-0000-4000-8000-000000000001', '88888888-8888-4888-8888-888888888888', '{"en":"Tea"}', '{"en":"Drinks"}', 2),
  ('99999999-0000-4000-8000-000000000001', '99999999-9999-4999-8999-999999999999', '{"en":"Tea"}', '{"en":"Drinks"}', 2);

set local role authenticated;

-- The owner -------------------------------------------------------------------
select set_config('request.jwt.claims', '{"sub":"e0000000-0000-4000-8000-0000000000aa","role":"authenticated"}', true);

select lives_ok(
  $$ insert into public.menu_items (cafeteria_id, name, category, price_aed)
     values ('88888888-8888-4888-8888-888888888888', '{"en":"Paratha","ml":"പൊറോട്ട"}', '{"en":"Breakfast"}', 2.5) $$,
  'an owner adds an item');
select results_eq(
  $$ with u as (update public.menu_items set price_aed = 3, is_available = false returning cafeteria_id)
     select count(*)::int, count(distinct cafeteria_id)::int from u $$,
  $$ values (2, 1) $$, 'editing everything only reaches their own items');
select throws_ok(
  $$ insert into public.menu_items (cafeteria_id, name, category, price_aed)
     values ('99999999-9999-4999-8999-999999999999', '{"en":"X"}', '{"en":"X"}', 1) $$,
  '42501', null, 'not into another cafeteria');
select throws_ok(
  $$ update public.menu_items set cafeteria_id = '99999999-9999-4999-8999-999999999999' $$,
  '42501', null, 'items cannot be moved to another cafeteria');
select throws_ok(
  $$ update public.menu_items set photo_url = 'https://example.com/x.png' $$,
  '42501', null, 'only the agreed columns');
select results_eq(
  $$ with d as (delete from public.menu_items returning cafeteria_id)
     select count(*)::int, count(distinct cafeteria_id)::int from d $$,
  $$ values (2, 1) $$, 'deleting everything only reaches their own items');
select results_eq(
  $$ with u as (update public.cafeterias set is_open = true, name = 'New name' returning slug)
     select slug from u $$,
  $$ values ('own-a') $$, 'an owner opens and renames only their own cafeteria');
select throws_ok(
  $$ update public.cafeterias set slug = 'other' where slug = 'own-a' $$,
  '42501', null, 'the web address stays');

-- Bad values straight through the API
select throws_ok(
  $$ insert into public.menu_items (cafeteria_id, name, category, price_aed)
     values ('88888888-8888-4888-8888-888888888888', '{"en":{"a":1}}', '{"en":"X"}', 1) $$,
  '23514', null, 'names must be text');
select throws_ok(
  $$ insert into public.menu_items (cafeteria_id, name, category, price_aed)
     values ('88888888-8888-4888-8888-888888888888', '{"en":" "}', '{"en":"X"}', 1) $$,
  '23514', null, 'the English name cannot be blank');
select throws_ok(
  $$ insert into public.menu_items (cafeteria_id, name, category, price_aed)
     values ('88888888-8888-4888-8888-888888888888', jsonb_build_object('en', 'X', 'ar', repeat('x', 81)), '{"en":"X"}', 1) $$,
  '23514', null, 'names stay short in every language');
select throws_ok(
  $$ insert into public.menu_items (cafeteria_id, name, category, price_aed)
     values ('88888888-8888-4888-8888-888888888888', '{"en":"X"}', '{"en":"X"}', 10000) $$,
  '23514', null, 'prices have a ceiling');
select throws_ok(
  $$ update public.cafeterias set phone = 'javascript:x' where slug = 'own-a' $$,
  '23514', null, 'the phone is digits');
select throws_ok(
  $$ update public.cafeterias set default_staff_lang = 'xx' where slug = 'own-a' $$,
  '23514', null, 'only languages the staff screens have');

select lives_ok(
  $$ insert into public.menu_items (cafeteria_id, name, category, price_aed)
     select '88888888-8888-4888-8888-888888888888', '{"en":"X"}', '{"en":"X"}', 1 from generate_series(1, 300) $$,
  '300 items fit');
select throws_ok(
  $$ insert into public.menu_items (cafeteria_id, name, category, price_aed)
     values ('88888888-8888-4888-8888-888888888888', '{"en":"X"}', '{"en":"X"}', 1) $$,
  'P0001', 'menu_full', 'one more does not');

-- Ordinary staff at the same cafeteria ------------------------------------------
select set_config('request.jwt.claims', '{"sub":"e0000000-0000-4000-8000-0000000000ab","role":"authenticated"}', true);
select is_empty($$ update public.menu_items set price_aed = 0 returning id $$, 'staff change no prices');
select is_empty($$ delete from public.menu_items returning id $$, 'staff delete nothing');
select is_empty($$ update public.cafeterias set is_open = false returning id $$, 'staff change no settings');

-- Signed out --------------------------------------------------------------------
set local role anon;
select throws_ok($$ update public.menu_items set price_aed = 0 $$, '42501', null, 'visitors change nothing');

select * from finish();
rollback;
