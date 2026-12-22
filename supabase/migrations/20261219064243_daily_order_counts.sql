-- Pilot metric: orders per day by source, for the admin page.
-- Rejected orders are counted on their own and left out of link/phone,
-- so a burst of junk link orders can't inflate the link share.
-- Days with no orders are filled in by the app.
create function public.daily_order_counts(p_cafeteria_id uuid, p_days int default 14)
returns table (order_date date, link int, phone int, rejected int)
language sql
stable
set search_path = ''
as $$
  select
    o.order_date,
    (count(*) filter (where o.source = 'link' and o.status <> 'rejected'))::int,
    (count(*) filter (where o.source = 'phone' and o.status <> 'rejected'))::int,
    (count(*) filter (where o.status = 'rejected'))::int
  from public.orders o
  where o.cafeteria_id = p_cafeteria_id
    -- Dubai date inline: service_role has no access to the private schema.
    and o.order_date > (now() at time zone 'Asia/Dubai')::date - least(greatest(p_days, 1), 366)
  group by o.order_date
  order by o.order_date desc;
$$;

-- Admin pages call this with the secret key; nobody else may.
revoke execute on function public.daily_order_counts(uuid, int) from public, anon, authenticated;
grant execute on function public.daily_order_counts(uuid, int) to service_role;
