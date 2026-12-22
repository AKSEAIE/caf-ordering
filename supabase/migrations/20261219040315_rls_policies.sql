-- Row level security.
-- * Anyone can read cafeterias and menus.
-- * Staff can read their own cafeteria's orders, items and customers, and can
--   change an order's status (only that column).
-- * Nobody writes tables directly: orders are created through the RPCs in the
--   next migration, and admin work uses the service role on the server.
-- * Customers read their own order through get_order_by_token(), never the table.

alter table public.cafeterias enable row level security;
alter table public.menu_items enable row level security;
alter table public.customers enable row level security;
alter table public.orders enable row level security;
alter table public.order_items enable row level security;
alter table public.staff_users enable row level security;
alter table private.order_counters enable row level security;

create function private.staff_cafeteria_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select cafeteria_id from public.staff_users where user_id = auth.uid()
$$;

-- Table privileges: read-only for API roles, plus status updates for staff.
revoke all on all tables in schema public from anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant update (status) on public.orders to authenticated;

-- Private helpers: only what policies and invoker functions need.
revoke all on all functions in schema private from public, anon, authenticated;
grant usage on schema private to authenticated;
grant execute on function private.staff_cafeteria_id() to authenticated;

create policy "anyone reads cafeterias"
  on public.cafeterias for select to anon, authenticated
  using (true);

create policy "anyone reads menu items"
  on public.menu_items for select to anon, authenticated
  using (true);

create policy "staff read own staff row"
  on public.staff_users for select to authenticated
  using (user_id = (select auth.uid()));

create policy "staff read own customers"
  on public.customers for select to authenticated
  using (cafeteria_id = (select private.staff_cafeteria_id()));

create policy "staff read own orders"
  on public.orders for select to authenticated
  using (cafeteria_id = (select private.staff_cafeteria_id()));

create policy "staff update own orders"
  on public.orders for update to authenticated
  using (cafeteria_id = (select private.staff_cafeteria_id()))
  with check (cafeteria_id = (select private.staff_cafeteria_id()));

create policy "staff read own order items"
  on public.order_items for select to authenticated
  using (
    exists (
      select 1 from public.orders o
      where o.id = order_id
        and o.cafeteria_id = (select private.staff_cafeteria_id())
    )
  );
