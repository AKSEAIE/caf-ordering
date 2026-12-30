-- A regular's saved pin is only used for the address it was dropped on.
begin;
select plan(3);

insert into public.cafeterias (id, slug, name) values
  ('abababab-abab-4bab-8bab-abababababab', 'pin-a', 'Pin A');
insert into public.menu_items (id, cafeteria_id, category, name, price_aed) values
  ('abababab-0000-4000-8000-000000000001', 'abababab-abab-4bab-8bab-abababababab', '{"en":"X"}', '{"en":"Tea"}', 1);
insert into auth.users (id, email) values ('f0000000-0000-4000-8000-0000000000aa', 'pin@test.test');
insert into public.staff_users (user_id, cafeteria_id) values
  ('f0000000-0000-4000-8000-0000000000aa', 'abababab-abab-4bab-8bab-abababababab');
insert into public.customers (cafeteria_id, phone, building_flat, lat, lng) values
  ('abababab-abab-4bab-8bab-abababababab', '0501000009', 'Bldg 1, Flat 2', 25.2, 55.3);

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"f0000000-0000-4000-8000-0000000000aa","role":"authenticated"}', true);

select public.create_phone_order('[{"menu_item_id":"abababab-0000-4000-8000-000000000001","qty":1}]', '0501000009', 'bldg 1, flat 2');
select is((select lat from public.orders where short_number = 1), 25.2::double precision, 'same address keeps the pin');

select public.create_phone_order('[{"menu_item_id":"abababab-0000-4000-8000-000000000001","qty":1}]', '0501000009', 'Bldg 77, Flat 1');
select is((select lat from public.orders where short_number = 2), null, 'a new address goes out without the old pin');
select is((select lat from public.customers), null, 'and the old pin is forgotten');

select * from finish();
rollback;
