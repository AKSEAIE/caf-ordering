-- New clients create their own cafeteria.

-- 'owner' will be allowed to edit the menu; 'staff' only work the board.
alter table public.staff_users
  add column role text not null default 'staff' check (role in ('owner', 'staff'));

-- Customer pages live at /{slug}, so a cafeteria can't take the app's own paths.
-- Keep in step with RESERVED_SLUGS in src/lib/admin/parse.ts.
alter table public.cafeterias
  add constraint cafeterias_slug_not_reserved check (slug not in (
    'admin', 'staff', 'api', 'login', 'signup', 'join', 'about', 'help', 'pricing', 'privacy', 'terms', 'www'
  ));

-- One cafeteria per account, made together with the owner's link to it.
-- It starts closed: an empty menu shouldn't take orders.
create function public.create_own_cafeteria(
  p_name text,
  p_slug text,
  p_phone text,
  p_staff_lang text,
  p_accepts_card boolean
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_id uuid;
begin
  if v_user is null then
    raise exception 'not_signed_in' using errcode = '42501';
  end if;
  if exists (select 1 from public.staff_users where user_id = v_user) then
    raise exception 'already_linked' using errcode = 'P0001';
  end if;
  if length(p_slug) > 40
    or p_phone is null or p_phone !~ '^\+?[0-9]{7,15}$'
    or p_staff_lang is null or p_staff_lang not in ('en', 'ml', 'hi', 'ur')
  then
    raise exception 'invalid_input' using errcode = '22023';
  end if;

  insert into public.cafeterias (name, slug, phone, default_staff_lang, accepts_card, is_open)
  values (trim(p_name), p_slug, p_phone, p_staff_lang, coalesce(p_accepts_card, false), false)
  returning id into v_id;

  -- The primary key on user_id stops a double tap from making two.
  insert into public.staff_users (user_id, cafeteria_id, role) values (v_user, v_id, 'owner');
  return v_id;
end;
$$;

revoke all on function public.create_own_cafeteria(text, text, text, text, boolean) from public, anon;
grant execute on function public.create_own_cafeteria(text, text, text, text, boolean) to authenticated;
