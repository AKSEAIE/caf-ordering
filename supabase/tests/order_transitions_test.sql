-- Order numbering and status lifecycle (run as postgres: trigger logic only;
-- access rules are in rls_test.sql).
begin;
select plan(14);

insert into public.cafeterias (id, slug, name) values
  ('11111111-1111-4111-8111-111111111111', 't-a', 'Test A'),
  ('22222222-2222-4222-8222-222222222222', 't-b', 'Test B');
insert into public.menu_items (id, cafeteria_id, category, name, price_aed) values
  ('aaaaaaaa-0000-4000-8000-000000000001', '11111111-1111-4111-8111-111111111111', '{"en":"Tea"}', '{"en":"Chai"}', 2),
  ('bbbbbbbb-0000-4000-8000-000000000001', '22222222-2222-4222-8222-222222222222', '{"en":"Tea"}', '{"en":"Chai"}', 3);

-- A leftover counter from yesterday must not affect today's numbers.
insert into private.order_counters values
  ('11111111-1111-4111-8111-111111111111', private.dubai_today() - 1, 57);

-- 1. The transition table, exhaustively.
select results_eq(
  $$ select f::text, t::text
     from unnest(enum_range(null::public.order_status)) f,
          unnest(enum_range(null::public.order_status)) t
     where private.order_transition_allowed(f, t)
     order by 1, 2 $$,
  $$ values ('accepted', 'cancelled'), ('accepted', 'out_for_delivery'), ('new', 'accepted'),
            ('new', 'rejected'), ('out_for_delivery', 'cancelled'), ('out_for_delivery', 'delivered') $$,
  'exactly the six lifecycle steps are allowed'
);

-- 2-4. Daily numbering per cafeteria.
select is(
  (public.place_order('t-a', '[{"menu_item_id":"aaaaaaaa-0000-4000-8000-000000000001","qty":2}]',
     'Ali', '0501234567', 'Bldg 1')->>'short_number')::int,
  1, 'first order today is #1 (yesterday''s counter ignored)');
select is(
  (public.place_order('t-a', '[{"menu_item_id":"aaaaaaaa-0000-4000-8000-000000000001","qty":1}]',
     'Sara', '0507654321', 'Bldg 2')->>'short_number')::int,
  2, 'second order is #2');
select is(
  (public.place_order('t-b', '[{"menu_item_id":"bbbbbbbb-0000-4000-8000-000000000001","qty":1}]',
     'Omar', '0509999999', 'Bldg 3')->>'short_number')::int,
  1, 'each cafeteria has its own counter');

-- 5. Total comes from menu prices.
select is(
  (select total_aed from public.orders
   where cafeteria_id = '11111111-1111-4111-8111-111111111111' and short_number = 1),
  4.00::numeric, 'total = qty x menu price');

-- 6. Orders can't be created in a later status.
select throws_ok(
  $$ insert into public.orders (cafeteria_id, source, status, customer_phone, building_flat, total_aed)
     values ('11111111-1111-4111-8111-111111111111', 'phone', 'accepted', '0501234567', 'x', 0) $$,
  '23514', null, 'a new order cannot start as accepted');

-- 7. Skipping a step is refused.
select throws_ok(
  $$ update public.orders set status = 'delivered'
     where cafeteria_id = '11111111-1111-4111-8111-111111111111' and short_number = 1 $$,
  '23514', null, 'new -> delivered is refused');

-- 8-11. The happy path stamps each step.
update public.orders set status = 'accepted'
  where cafeteria_id = '11111111-1111-4111-8111-111111111111' and short_number = 1;
select isnt(
  (select accepted_at from public.orders
   where cafeteria_id = '11111111-1111-4111-8111-111111111111' and short_number = 1),
  null, 'accepting stamps accepted_at');

-- 9. Each status change is broadcast on the order's token topic.
select ok(
  exists (
    select 1 from realtime.messages
    where topic = 'order:' || (select token from public.orders
                               where cafeteria_id = '11111111-1111-4111-8111-111111111111'
                                 and short_number = 1)
  ),
  'status change is broadcast to order:<token>');

update public.orders set status = 'out_for_delivery'
  where cafeteria_id = '11111111-1111-4111-8111-111111111111' and short_number = 1;
update public.orders set status = 'delivered'
  where cafeteria_id = '11111111-1111-4111-8111-111111111111' and short_number = 1;
select isnt(
  (select out_for_delivery_at from public.orders
   where cafeteria_id = '11111111-1111-4111-8111-111111111111' and short_number = 1),
  null, 'out_for_delivery stamps its time');
select isnt(
  (select delivered_at from public.orders
   where cafeteria_id = '11111111-1111-4111-8111-111111111111' and short_number = 1),
  null, 'delivered stamps its time');

-- 12. Delivered is final.
select throws_ok(
  $$ update public.orders set status = 'new'
     where cafeteria_id = '11111111-1111-4111-8111-111111111111' and short_number = 1 $$,
  '23514', null, 'delivered is final');

-- 13-14. Rejected is final too.
update public.orders set status = 'rejected'
  where cafeteria_id = '11111111-1111-4111-8111-111111111111' and short_number = 2;
select isnt(
  (select rejected_at from public.orders
   where cafeteria_id = '11111111-1111-4111-8111-111111111111' and short_number = 2),
  null, 'rejecting stamps rejected_at');
select throws_ok(
  $$ update public.orders set status = 'accepted'
     where cafeteria_id = '11111111-1111-4111-8111-111111111111' and short_number = 2 $$,
  '23514', null, 'rejected is final');

select * from finish();
rollback;
