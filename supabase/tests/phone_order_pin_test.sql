-- A regular's saved area and pin are only used for the address they belong to.
begin;
select plan(8);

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

select public.create_phone_order('[{"menu_item_id":"abababab-0000-4000-8000-000000000001","qty":1}]', '0501000009', 'Bldg 77, Flat 1', p_area => ' Al Nahda 2 ');
select is((select area from public.orders where short_number = 3), 'Al Nahda 2', 'the area is saved on the order');
select public.create_phone_order('[{"menu_item_id":"abababab-0000-4000-8000-000000000001","qty":1}]', '0501000009', 'Bldg 77, Flat 1');
select is((select area from public.orders where short_number = 4), 'Al Nahda 2', 'same building keeps the saved area');
select is(public.lookup_customer('0501000009') ->> 'area', 'Al Nahda 2', 'and it is offered to staff next time');

reset role;
update public.customers set lat = 25.2, lng = 55.3 where phone = '0501000009';
set local role authenticated;
select public.create_phone_order('[{"menu_item_id":"abababab-0000-4000-8000-000000000001","qty":1}]', '0501000009', 'Bldg 77, Flat 1', p_area => 'Al Qusais');
select is((select lat from public.orders where short_number = 5), null, 'a new area drops the pin');
select public.create_phone_order('[{"menu_item_id":"abababab-0000-4000-8000-000000000001","qty":1}]', '0501000009', 'Bldg 5');
select is((select area from public.orders where short_number = 6), null, 'a new building drops the old area');

select * from finish();
rollback;
