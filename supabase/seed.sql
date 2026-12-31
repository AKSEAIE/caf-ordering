-- Demo cafeteria for local development, using the menu from the wireframes.
-- Paratha and Omelette prices are not in the wireframes: placeholders.
-- Translations are machine-drafted and need a native speaker's check.

insert into public.cafeterias (id, slug, name, phone, default_staff_lang, customer_langs)
values (
  '00000000-0000-4000-8000-000000000001',
  'al-noor',
  'Al Noor Cafeteria',
  '+97140000000',
  'ml',
  '{en,ar}'
);

insert into public.menu_items (cafeteria_id, category, name, price_aed, sort_order)
select '00000000-0000-4000-8000-000000000001', category::jsonb, name::jsonb, price, sort_order
from (values
  (
    '{"en":"Tea & Coffee","ar":"شاي وقهوة","ml":"ചായ & കാപ്പി","hi":"चाय और कॉफ़ी","ur":"چائے اور کافی"}',
    '{"en":"Karak Chai","ar":"شاي كرك","ml":"കറക് ചായ","hi":"कड़क चाय","ur":"کڑک چائے"}',
    2.00, 10
  ),
  (
    '{"en":"Sandwiches","ar":"سندويشات","ml":"സാൻഡ്‌വിച്ചുകൾ","hi":"सैंडविच","ur":"سینڈوچ"}',
    '{"en":"Chicken Shawarma","ar":"شاورما دجاج","ml":"ചിക്കൻ ഷവർമ","hi":"चिकन शवर्मा","ur":"چکن شوارما"}',
    8.00, 20
  ),
  (
    '{"en":"Sandwiches","ar":"سندويشات","ml":"സാൻഡ്‌വിച്ചുകൾ","hi":"सैंडविच","ur":"سینڈوچ"}',
    '{"en":"Falafel Sandwich","ar":"ساندويتش فلافل","ml":"ഫലാഫൽ സാൻഡ്‌വിച്ച്","hi":"फलाफल सैंडविच","ur":"فلافل سینڈوچ"}',
    5.00, 30
  ),
  (
    '{"en":"Juices","ar":"عصائر","ml":"ജ്യൂസുകൾ","hi":"जूस","ur":"جوس"}',
    '{"en":"Fresh Orange Juice","ar":"عصير برتقال طازج","ml":"ഫ്രഷ് ഓറഞ്ച് ജ്യൂസ്","hi":"ताज़ा संतरे का जूस","ur":"تازہ اورنج جوس"}',
    10.00, 40
  ),
  (
    '{"en":"Breakfast","ar":"فطور","ml":"പ്രഭാതഭക്ഷണം","hi":"नाश्ता","ur":"ناشتہ"}',
    '{"en":"Paratha","ar":"براتا","ml":"പൊറോട്ട","hi":"पराठा","ur":"پراٹھا"}',
    2.00, 50
  ),
  (
    '{"en":"Breakfast","ar":"فطور","ml":"പ്രഭാതഭക്ഷണം","hi":"नाश्ता","ur":"ناشتہ"}',
    '{"en":"Omelette","ar":"أومليت","ml":"ഓംലെറ്റ്","hi":"ऑमलेट","ur":"آملیٹ"}',
    6.00, 60
  )
) as m(category, name, price, sort_order);

-- Temporary drawings (public/sample-food) until there are real photos.
update public.menu_items
set photo_url = '/sample-food/' || replace(lower(name->>'en'), ' ', '-') || '.svg'
where cafeteria_id = '00000000-0000-4000-8000-000000000001';

-- Local-only staff login for Al Noor (never used outside `supabase db reset`).
-- Real staff accounts are created from the admin screen (milestone f).
do $$
declare
  v_user uuid := '00000000-0000-4000-8000-0000000000a1';
  v_email text := 'staff@alnoor.test';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', v_user, 'authenticated', 'authenticated', v_email,
    extensions.crypt('local-005d136345e8', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_user, v_user::text,
    jsonb_build_object('sub', v_user::text, 'email', v_email, 'email_verified', true),
    'email', now(), now(), now()
  );
  insert into public.staff_users (user_id, cafeteria_id)
  values (v_user, '00000000-0000-4000-8000-000000000001');
end
$$;

-- Local test admin login (ADMIN_EMAIL=admin@caf.test in .env.local). Local only.
do $$
declare
  v_user uuid := '00000000-0000-4000-8000-0000000000ad';
  v_email text := 'admin@caf.test';
begin
  insert into auth.users (
    instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
    raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
    confirmation_token, email_change, email_change_token_new, recovery_token
  ) values (
    '00000000-0000-0000-0000-000000000000', v_user, 'authenticated', 'authenticated', v_email,
    extensions.crypt('local-a86bc4fb0700', extensions.gen_salt('bf')), now(),
    '{"provider":"email","providers":["email"]}', '{}', now(), now(), '', '', '', ''
  );
  insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
  values (
    gen_random_uuid(), v_user, v_user::text,
    jsonb_build_object('sub', v_user::text, 'email', v_email, 'email_verified', true),
    'email', now(), now(), now()
  );
end
$$;
