-- New clients creating their own cafeteria.
begin;
select plan(13);

insert into auth.users (id, email) values
  ('d0000000-0000-4000-8000-0000000000aa', 'new-a@test.test'),
  ('d0000000-0000-4000-8000-0000000000bb', 'new-b@test.test');

set local role anon;
select throws_ok(
  $$ select public.create_own_cafeteria('X', 'signup-x', '0501234567', 'en', false) $$,
  '42501', null, 'signed-out visitors cannot create one');

set local role authenticated;
select set_config('request.jwt.claims', '{"sub":"d0000000-0000-4000-8000-0000000000aa","role":"authenticated"}', true);

select throws_ok(
  $$ select public.create_own_cafeteria('Staff', 'staff', '0501234567', 'en', false) $$,
  '23514', null, 'the app''s own paths cannot be taken');
select throws_ok(
  $$ select public.create_own_cafeteria('X', 'Bad Slug', '0501234567', 'en', false) $$,
  '23514', null, 'the link name must fit in a web address');
select throws_ok(
  $$ select public.create_own_cafeteria('  ', 'signup-x', '0501234567', 'en', false) $$,
  '23514', null, 'a name is needed');
select throws_ok(
  $$ select public.create_own_cafeteria('X', 'signup-x', 'call me', 'en', false) $$,
  '22023', null, 'a real phone is needed');
select throws_ok(
  $$ select public.create_own_cafeteria('X', 'signup-x', '0501234567', 'fr', false) $$,
  '22023', null, 'only languages the staff screens have');

select lives_ok(
  $$ select public.create_own_cafeteria('Signup A', 'signup-a', '0501234567', 'ml', true) $$,
  'a new account creates its cafeteria');
select results_eq(
  $$ select s.role, c.slug, c.is_open, c.accepts_card, c.default_staff_lang
     from public.staff_users s join public.cafeterias c on c.id = s.cafeteria_id $$,
  $$ values ('owner', 'signup-a', false, true, 'ml') $$,
  'the account owns it, and it starts closed');
select throws_ok(
  $$ select public.create_own_cafeteria('Second', 'signup-second', '0501234567', 'en', false) $$,
  'P0001', 'already_linked', 'one cafeteria per account');
select throws_ok(
  $$ update public.staff_users set role = 'owner' $$,
  '42501', null, 'nobody changes their own role');
select throws_ok(
  $$ update public.cafeterias set slug = 'signup-z' $$,
  '42501', null, 'the web address cannot be changed afterwards');

select set_config('request.jwt.claims', '{"sub":"d0000000-0000-4000-8000-0000000000bb","role":"authenticated"}', true);
select throws_ok(
  $$ select public.create_own_cafeteria('Signup A', 'signup-a', '0501234567', 'en', false) $$,
  '23505', null, 'a link name is used once');
select is((select count(*)::int from public.staff_users), 0, 'a failed try leaves the account free to try again');

select * from finish();
rollback;
