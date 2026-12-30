-- The record book: totals, closing a day, and who can do it.
begin;
select plan(13);

insert into public.cafeterias (id, slug, name) values
  ('66666666-6666-4666-8666-666666666666', 'rec-a', 'Records A'),
  ('77777777-7777-4777-8777-777777777777', 'rec-b', 'Records B');
insert into auth.users (id, email) values
  ('c0000000-0000-4000-8000-0000000000aa', 'rec-a@test.test'),
  ('c0000000-0000-4000-8000-0000000000bb', 'rec-b@test.test'),
  ('c0000000-0000-4000-8000-0000000000cc', 'nobody@test.test');
insert into public.staff_users (user_id, cafeteria_id) values
  ('c0000000-0000-4000-8000-0000000000aa', '66666666-6666-4666-8666-666666666666'),
  ('c0000000-0000-4000-8000-0000000000bb', '77777777-7777-4777-8777-777777777777');

-- Five orders today in A: cash, card, rejected, cancelled, and one left open.
insert into public.orders (cafeteria_id, source, payment, customer_name, customer_phone, building_flat, total_aed)
values
  ('66666666-6666-4666-8666-666666666666', 'link', 'cash', 'cash', '0501000001', 'x', 10),
  ('66666666-6666-4666-8666-666666666666', 'phone', 'card', 'card', '0501000001', 'x', 7.5),
  ('66666666-6666-4666-8666-666666666666', 'link', 'cash', 'rejected', '0501000001', 'x', 100),
  ('66666666-6666-4666-8666-666666666666', 'link', 'cash', 'cancelled', '0501000001', 'x', 200),
  ('66666666-6666-4666-8666-666666666666', 'link', 'cash', 'open', '0501000001', 'x', 400);
update public.orders set status = 'rejected'
  where cafeteria_id = '66666666-6666-4666-8666-666666666666' and customer_name = 'rejected';
update public.orders set status = 'accepted'
  where cafeteria_id = '66666666-6666-4666-8666-666666666666' and customer_name <> 'rejected';
update public.orders set status = 'cancelled'
  where cafeteria_id = '66666666-6666-4666-8666-666666666666' and customer_name = 'cancelled';
update public.orders set status = 'out_for_delivery'
  where cafeteria_id = '66666666-6666-4666-8666-666666666666' and customer_name in ('cash', 'card');
update public.orders set status = 'delivered'
  where cafeteria_id = '66666666-6666-4666-8666-666666666666' and customer_name in ('cash', 'card');

select isnt((select cancelled_at from public.orders where customer_name = 'cancelled'
  and cafeteria_id = '66666666-6666-4666-8666-666666666666'), null, 'cancelling stamps its time');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-0000000000aa","role":"authenticated"}', true);

select results_eq(
  $$ select delivered, cash_aed, card_aed, link, phone, rejected, cancelled, open
     from public.day_records((now() at time zone 'Asia/Dubai')::date, (now() at time zone 'Asia/Dubai')::date) $$,
  $$ values (2, 10::numeric, 7.5::numeric, 1, 1, 1, 1, 1) $$,
  'money counts delivered orders only, split by cash and card');
select throws_ok($$ select public.close_day((now() at time zone 'Asia/Dubai')::date) $$, 'P0001', 'open_orders',
  'a day with an unfinished order cannot be closed');
select throws_ok($$ select public.close_day('2001-01-01') $$, 'P0001', 'no_orders',
  'a day without orders cannot be closed');

update public.orders set status = 'cancelled' where customer_name = 'open';
select lives_ok($$ select public.close_day((now() at time zone 'Asia/Dubai')::date) $$, 'staff can close a finished day');
select is((select closed_at is not null and late_orders = 0
  from public.day_records((now() at time zone 'Asia/Dubai')::date, (now() at time zone 'Asia/Dubai')::date)), true, 'the day shows as closed');
select throws_ok(
  $$ insert into public.day_closings values ('66666666-6666-4666-8666-666666666666', '2001-01-01') $$,
  '42501', null, 'closings are only written through close_day');

-- A late order after closing.
reset role;
update public.day_closings set closed_at = now() - interval '1 minute'
  where cafeteria_id = '66666666-6666-4666-8666-666666666666';
set local role authenticated;
select is((select late_orders > 0 from public.day_records((now() at time zone 'Asia/Dubai')::date, (now() at time zone 'Asia/Dubai')::date)),
  true, 'orders after closing are flagged');
select lives_ok($$ select public.close_day((now() at time zone 'Asia/Dubai')::date) $$, 'the day can be closed again');

-- Other people.
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-0000000000bb","role":"authenticated"}', true);
select is((select count(*)::int from public.day_records('2000-01-01', '2100-01-01')), 0,
  'staff of B see none of A''s records');
select is((select count(*)::int from public.day_closings), 0, 'nor A''s closings');
select set_config('request.jwt.claims', '{"sub":"c0000000-0000-4000-8000-0000000000cc","role":"authenticated"}', true);
select throws_ok($$ select public.close_day(current_date) $$, '42501', 'not_staff',
  'a login that is not staff cannot close a day');
reset role;
set local role anon;
select throws_ok($$ select * from public.day_records('2000-01-01', '2100-01-01') $$, '42501', null,
  'customers cannot read records');

select * from finish();
rollback;
