-- Order lifecycle rules, enforced in the database so no client can skip them.
--   new -> accepted | rejected
--   accepted -> out_for_delivery
--   out_for_delivery -> delivered
-- Keep in sync with src/lib/orders/status.ts.

create function private.dubai_today()
returns date
language sql
stable
set search_path = ''
as $$
  select (now() at time zone 'Asia/Dubai')::date
$$;

create function private.order_transition_allowed(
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
    when 'accepted' then to_status = 'out_for_delivery'
    when 'out_for_delivery' then to_status = 'delivered'
    else false
  end
$$;

-- New orders always start as 'new' and get the next number for today.
create function private.orders_before_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status <> 'new' then
    raise exception 'order must start as new' using errcode = 'check_violation';
  end if;

  new.order_date := private.dubai_today();

  insert into private.order_counters as c (cafeteria_id, order_date, last_number)
  values (new.cafeteria_id, new.order_date, 1)
  on conflict (cafeteria_id, order_date)
    do update set last_number = c.last_number + 1
  returning c.last_number into new.short_number;

  return new;
end;
$$;

create trigger orders_before_insert
  before insert on public.orders
  for each row execute function private.orders_before_insert();

-- Status changes must follow the lifecycle; each step stamps its time.
create function private.orders_before_update()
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
      else null;
    end case;
  end if;

  return new;
end;
$$;

create trigger orders_before_update
  before update on public.orders
  for each row execute function private.orders_before_update();

-- Customers have no login, so they can't use RLS-filtered table subscriptions.
-- Instead each status change is broadcast on a public topic named after the
-- order's unguessable token. The payload carries no personal data.
create function private.orders_broadcast_status()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform realtime.send(
    jsonb_build_object('status', new.status, 'changed_at', now()),
    'status',
    'order:' || new.token,
    false
  );
  return null;
end;
$$;

create trigger orders_broadcast_status
  after update of status on public.orders
  for each row
  when (old.status is distinct from new.status)
  execute function private.orders_broadcast_status();

-- Staff boards subscribe to row changes (filtered by RLS).
alter publication supabase_realtime add table public.orders;
