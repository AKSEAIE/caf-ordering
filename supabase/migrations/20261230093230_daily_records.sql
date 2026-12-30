-- The cafeteria's daily record book: cancelling, closing a day, daily totals.

alter table public.orders add column cancelled_at timestamptz;

--   new -> accepted | rejected
--   accepted -> out_for_delivery | cancelled
--   out_for_delivery -> delivered | cancelled
-- Keep in sync with src/lib/orders/status.ts.
create or replace function private.order_transition_allowed(
  from_status public.order_status,
  to_status public.order_status
)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case from_status
    when 'new' then to_status in ('accepted', 'rejected')
    when 'accepted' then to_status in ('out_for_delivery', 'cancelled')
    when 'out_for_delivery' then to_status in ('delivered', 'cancelled')
    else false
  end
$$;

create or replace function private.orders_before_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status is distinct from old.status then
    if not private.order_transition_allowed(old.status, new.status) then
      raise exception 'invalid status change: % -> %', old.status, new.status
        using errcode = 'check_violation';
    end if;

    case new.status
      when 'accepted' then new.accepted_at := now();
      when 'rejected' then new.rejected_at := now();
      when 'out_for_delivery' then new.out_for_delivery_at := now();
      when 'delivered' then new.delivered_at := now();
      when 'cancelled' then new.cancelled_at := now();
      else null;
    end case;
  end if;

  return new;
end;
$$;

-- One row per day staff have closed. Totals are always worked out from the
-- orders, so the book can't disagree with them.
create table public.day_closings (
  cafeteria_id uuid not null references public.cafeterias on delete cascade,
  order_date date not null,
  closed_at timestamptz not null default now(),
  primary key (cafeteria_id, order_date)
);
alter table public.day_closings enable row level security;
revoke all on public.day_closings from anon, authenticated;
grant select on public.day_closings to authenticated;
create policy "staff read own day closings"
  on public.day_closings for select to authenticated
  using (cafeteria_id = (select private.staff_cafeteria_id()));

-- Files a day. Refused while any of its orders is unfinished. Closing again
-- (after a late order) moves closed_at forward.
create function public.close_day(p_date date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_cafeteria_id uuid := private.staff_cafeteria_id();
begin
  if v_cafeteria_id is null then
    raise exception 'not_staff' using errcode = '42501';
  end if;
  if not exists (
    select 1 from public.orders o where o.cafeteria_id = v_cafeteria_id and o.order_date = p_date
  ) then
    raise exception 'no_orders' using errcode = 'P0001';
  end if;
  if exists (
    select 1 from public.orders o
    where o.cafeteria_id = v_cafeteria_id and o.order_date = p_date
      and o.status in ('new', 'accepted', 'out_for_delivery')
  ) then
    raise exception 'open_orders' using errcode = 'P0001';
  end if;

  insert into public.day_closings (cafeteria_id, order_date)
  values (v_cafeteria_id, p_date)
  on conflict (cafeteria_id, order_date) do update set closed_at = now();
end;
$$;

-- Totals per day with orders, newest first. Money and link/phone count
-- delivered orders only. Runs as the caller, so RLS applies.
create function public.day_records(p_from date, p_to date)
returns table (
  order_date date,
  delivered int,
  cash_aed numeric,
  card_aed numeric,
  link int,
  phone int,
  rejected int,
  cancelled int,
  open int,
  closed_at timestamptz,
  late_orders int
)
language sql
stable
set search_path = ''
as $$
  select
    o.order_date,
    (count(*) filter (where o.status = 'delivered'))::int,
    coalesce(sum(o.total_aed) filter (where o.status = 'delivered' and o.payment = 'cash'), 0),
    coalesce(sum(o.total_aed) filter (where o.status = 'delivered' and o.payment = 'card'), 0),
    (count(*) filter (where o.status = 'delivered' and o.source = 'link'))::int,
    (count(*) filter (where o.status = 'delivered' and o.source = 'phone'))::int,
    (count(*) filter (where o.status = 'rejected'))::int,
    (count(*) filter (where o.status = 'cancelled'))::int,
    (count(*) filter (where o.status in ('new', 'accepted', 'out_for_delivery')))::int,
    c.closed_at,
    (count(*) filter (where o.created_at > c.closed_at))::int
  from public.orders o
  left join public.day_closings c
    on c.cafeteria_id = o.cafeteria_id and c.order_date = o.order_date
  where o.cafeteria_id = (select private.staff_cafeteria_id())
    and o.order_date between p_from and p_to
  group by o.order_date, c.closed_at
  order by o.order_date desc;
$$;

revoke all on function public.close_day(date) from public, anon;
revoke all on function public.day_records(date, date) from public, anon;
grant execute on function public.close_day(date) to authenticated;
grant execute on function public.day_records(date, date) to authenticated;
