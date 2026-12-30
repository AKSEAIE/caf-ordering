-- Owners run their own menu and settings. Row level security decides whose
-- rows; column grants decide what. Everyone else still changes nothing.

create function private.owned_cafeteria_id()
returns uuid
language sql
stable
security definer
set search_path = ''
as $$
  select cafeteria_id from public.staff_users where user_id = auth.uid() and role = 'owner'
$$;
revoke all on function private.owned_cafeteria_id() from public, anon;
grant execute on function private.owned_cafeteria_id() to authenticated;

grant insert (cafeteria_id, name, category, price_aed, is_available, sort_order)
  on public.menu_items to authenticated;
grant update (name, category, price_aed, is_available, sort_order)
  on public.menu_items to authenticated;
grant delete on public.menu_items to authenticated;

-- Not the slug: changing it breaks printed QR codes, so that stays with the admin.
grant update (name, phone, delivery_minutes_min, delivery_minutes_max, default_staff_lang, accepts_card, is_open)
  on public.cafeterias to authenticated;

create policy "owners add menu items"
  on public.menu_items for insert to authenticated
  with check (cafeteria_id = (select private.owned_cafeteria_id()));

create policy "owners edit menu items"
  on public.menu_items for update to authenticated
  using (cafeteria_id = (select private.owned_cafeteria_id()))
  with check (cafeteria_id = (select private.owned_cafeteria_id()));

create policy "owners delete menu items"
  on public.menu_items for delete to authenticated
  using (cafeteria_id = (select private.owned_cafeteria_id()));

create policy "owners edit their cafeteria"
  on public.cafeterias for update to authenticated
  using (id = (select private.owned_cafeteria_id()))
  with check (id = (select private.owned_cafeteria_id()));

-- The forms check all this too, but an owner's login can reach the API directly.
-- Names and categories: text only, at most 80 characters, English not blank.
alter table public.menu_items
  add constraint menu_items_name_text check (
    jsonb_typeof(name) = 'object'
    and trim(name ->> 'en') <> ''
    and pg_column_size(name) < 4000
    and not jsonb_path_exists(name, '$.* ? (@.type() != "string" || @ like_regex "^.{81}" flag "s")')
  ),
  add constraint menu_items_category_text check (
    jsonb_typeof(category) = 'object'
    and trim(category ->> 'en') <> ''
    and pg_column_size(category) < 4000
    and not jsonb_path_exists(category, '$.* ? (@.type() != "string" || @ like_regex "^.{81}" flag "s")')
  ),
  add constraint menu_items_price_max check (price_aed <= 9999);

alter table public.cafeterias
  add constraint cafeterias_phone_digits check (phone ~ '^\+?[0-9]{7,15}$'),
  add constraint cafeterias_staff_lang check (default_staff_lang in ('en', 'ml', 'hi', 'ur')),
  add constraint cafeterias_minutes_max check (delivery_minutes_max <= 240);

-- Far above any real cafeteria; stops an account from filling the database.
create function private.limit_menu_size()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.menu_items where cafeteria_id = new.cafeteria_id) >= 300 then
    raise exception 'menu_full' using errcode = 'P0001';
  end if;
  return new;
end;
$$;
revoke all on function private.limit_menu_size() from public, anon, authenticated;

create trigger menu_items_limit
  before insert on public.menu_items
  for each row execute function private.limit_menu_size();
