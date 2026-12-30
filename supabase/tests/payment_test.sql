-- Cash or card machine, and cafeterias without a machine.
begin;
select plan(8);

insert into public.cafeterias (id, slug, name, accepts_card) values
  ('44444444-4444-4444-8444-444444444444', 'has-machine', 'Has machine', true),
  ('55555555-5555-4555-8555-555555555555', 'cash-only', 'Cash only', false);
insert into public.menu_items (id, cafeteria_id, category, name, price_aed) values
  ('dddddddd-0000-4000-8000-000000000001', '44444444-4444-4444-8444-444444444444', '{"en":"X"}', '{"en":"Tea"}', 1),
  ('dddddddd-0000-4000-8000-000000000002', '55555555-5555-4555-8555-555555555555', '{"en":"X"}', '{"en":"Tea"}', 1);
insert into auth.users (id, email) values ('b0000000-0000-4000-8000-0000000000bb', 'pay@test.test');
insert into public.staff_users (user_id, cafeteria_id) values
  ('b0000000-0000-4000-8000-0000000000bb', '55555555-5555-4555-8555-555555555555');

set local role anon;
-- Placed first, then read: a statement can't see a row its own function call
-- just inserted.
select set_config('test.card', public.place_order('has-machine',
  '[{"menu_item_id":"dddddddd-0000-4000-8000-000000000001","qty":1}]', 'A', '0501000001', 'Flat 1',
  p_payment => 'card') ->> 'token', true);
select set_config('test.cash', public.place_order('has-machine',
  '[{"menu_item_id":"dddddddd-0000-4000-8000-000000000001","qty":1}]', 'A', '0501000001', 'Flat 1') ->> 'token', true);
select is(public.get_order_by_token(current_setting('test.card')) ->> 'payment', 'card',
  'customer can choose the card machine');
select is(public.get_order_by_token(current_setting('test.cash')) ->> 'payment', 'cash',
  'cash is the default');
select throws_ok($$ select public.place_order('cash-only',
  '[{"menu_item_id":"dddddddd-0000-4000-8000-000000000002","qty":1}]', 'A', '0501000001', 'Flat 1', p_payment => 'card') $$,
  'P0001', 'card_unavailable', 'no card orders where there is no machine');
select lives_ok($$ select public.place_order('cash-only',
  '[{"menu_item_id":"dddddddd-0000-4000-8000-000000000002","qty":1}]', 'A', '0501000001', 'Flat 1', p_payment => 'cash') $$,
  'cash still works there');
select throws_ok($$ select public.place_order('has-machine',
  '[{"menu_item_id":"dddddddd-0000-4000-8000-000000000001","qty":1}]', 'A', '0501000001', 'Flat 1', p_payment => 'online') $$,
  'P0001', 'invalid_payment', 'other payment methods are refused');

reset role;
set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"b0000000-0000-4000-8000-0000000000bb","role":"authenticated"}', true);
select throws_ok($$ select public.create_phone_order(
  '[{"menu_item_id":"dddddddd-0000-4000-8000-000000000002","qty":1}]', '0501000002', 'Flat 2', p_payment => 'card') $$,
  'P0001', 'card_unavailable', 'the rule covers phone orders too');

reset role;
update public.cafeterias set accepts_card = true where slug = 'cash-only';
set local role authenticated;
select lives_ok($$ select public.create_phone_order(
  '[{"menu_item_id":"dddddddd-0000-4000-8000-000000000002","qty":1}]', '0501000002', 'Flat 2', p_payment => 'card') $$,
  'staff can take a card phone order');
select is((select count(*)::int from public.orders where payment = 'card' and source = 'phone'), 1,
  'and it is saved as card');

select * from finish();
rollback;
