-- Two more sample cafeterias for local development, so the customer's home
-- screen has several to show. Runs after seed.sql.
-- Translations are machine-drafted and need a native speaker's check.
-- photo_url: temporary drawings from public/sample-food.

insert into public.cafeterias
  (id, slug, name, phone, default_staff_lang, customer_langs, delivery_minutes_min, delivery_minutes_max, accepts_card)
values
  ('00000000-0000-4000-8000-000000000002', 'karak-corner', 'Karak Corner', '+97140000002', 'hi', '{en,ar}', 15, 25, false),
  ('00000000-0000-4000-8000-000000000003', 'malabar-kitchen', 'Malabar Kitchen', '+97140000003', 'ml', '{en,ar}', 30, 45, true);

insert into public.menu_items (cafeteria_id, category, name, price_aed, photo_url, sort_order)
select ('00000000-0000-4000-8000-00000000000' || cafeteria)::uuid, category::jsonb, name::jsonb, price,
  '/sample-food/' || photo || '.svg', sort_order
from (values
  (2, '{"en":"Tea","ar":"شاي","ml":"ചായ","hi":"चाय","ur":"چائے"}',
    '{"en":"Karak Chai","ar":"شاي كرك","ml":"കറക് ചായ","hi":"कड़क चाय","ur":"کڑک چائے"}', 1.50, 'karak-chai', 10),
  (2, '{"en":"Tea","ar":"شاي","ml":"ചായ","hi":"चाय","ur":"چائے"}',
    '{"en":"Ginger Tea","ar":"شاي بالزنجبيل","ml":"ഇഞ്ചി ചായ","hi":"अदरक चाय","ur":"ادرک چائے"}', 2.00, 'ginger-tea', 20),
  (2, '{"en":"Snacks","ar":"وجبات خفيفة","ml":"ലഘുഭക്ഷണം","hi":"स्नैक्स","ur":"اسنیکس"}',
    '{"en":"Samosa","ar":"سمبوسة","ml":"സമോസ","hi":"समोसा","ur":"سموسہ"}', 1.00, 'samosa', 30),
  (2, '{"en":"Snacks","ar":"وجبات خفيفة","ml":"ലഘുഭക്ഷണം","hi":"स्नैक्स","ur":"اسنیکس"}',
    '{"en":"Cheese Paratha","ar":"براتا بالجبن","ml":"ചീസ് പൊറോട്ട","hi":"चीज़ पराठा","ur":"چیز پراٹھا"}', 4.00, 'paratha', 40),
  (2, '{"en":"Sweets","ar":"حلويات","ml":"മധുരപലഹാരങ്ങൾ","hi":"मिठाई","ur":"مٹھائی"}',
    '{"en":"Luqaimat","ar":"لقيمات","ml":"ലുഖൈമത്","hi":"लुक़ैमात","ur":"لقیمات"}', 10.00, 'luqaimat', 50),
  (2, '{"en":"Juices","ar":"عصائر","ml":"ജ്യൂസുകൾ","hi":"जूस","ur":"جوس"}',
    '{"en":"Lemon Mint","ar":"ليمون بالنعناع","ml":"ലെമൺ മിന്റ്","hi":"नींबू पुदीना","ur":"لیموں پودینہ"}', 8.00, 'lemon-mint', 60),
  (3, '{"en":"Breakfast","ar":"فطور","ml":"പ്രഭാതഭക്ഷണം","hi":"नाश्ता","ur":"ناشتہ"}',
    '{"en":"Masala Dosa","ar":"ماسالا دوسا","ml":"മസാല ദോശ","hi":"मसाला डोसा","ur":"مسالہ ڈوسا"}', 8.00, 'masala-dosa', 10),
  (3, '{"en":"Breakfast","ar":"فطور","ml":"പ്രഭാതഭക്ഷണം","hi":"नाश्ता","ur":"ناشتہ"}',
    '{"en":"Idli","ar":"إدلي","ml":"ഇഡ്ഡലി","hi":"इडली","ur":"اڈلی"}', 6.00, 'idli', 20),
  (3, '{"en":"Main dishes","ar":"أطباق رئيسية","ml":"പ്രധാന വിഭവങ്ങൾ","hi":"मुख्य व्यंजन","ur":"مرکزی پکوان"}',
    '{"en":"Chicken Biryani","ar":"برياني دجاج","ml":"ചിക്കൻ ബിരിയാണി","hi":"चिकन बिरयानी","ur":"چکن بریانی"}', 15.00, 'chicken-biryani', 30),
  (3, '{"en":"Main dishes","ar":"أطباق رئيسية","ml":"പ്രധാന വിഭവങ്ങൾ","hi":"मुख्य व्यंजन","ur":"مرکزی پکوان"}',
    '{"en":"Kerala Porotta","ar":"براتا كيرالا","ml":"കേരള പൊറോട്ട","hi":"केरल परोटा","ur":"کیرالا پراٹھا"}', 1.50, 'paratha', 40),
  (3, '{"en":"Snacks","ar":"وجبات خفيفة","ml":"ലഘുഭക്ഷണം","hi":"स्नैक्स","ur":"اسنیکس"}',
    '{"en":"Banana Fritters","ar":"موز مقلي","ml":"പഴംപൊരി","hi":"केले के पकौड़े","ur":"کیلے کے پکوڑے"}', 3.00, 'banana-fritters', 50),
  (3, '{"en":"Juices","ar":"عصائر","ml":"ജ്യൂസുകൾ","hi":"जूस","ur":"جوس"}',
    '{"en":"Mango Juice","ar":"عصير مانجو","ml":"മാംഗോ ജ്യൂസ്","hi":"आम का जूस","ur":"آم کا جوس"}', 10.00, 'mango-juice', 60)
) as m(cafeteria, category, name, price, photo, sort_order);

-- Local-only owner logins, with the same password as staff@alnoor.test.
do $$
declare
  v_login record;
begin
  for v_login in
    select * from (values
      ('00000000-0000-4000-8000-0000000000a2'::uuid, 'staff@karak.test', '00000000-0000-4000-8000-000000000002'::uuid),
      ('00000000-0000-4000-8000-0000000000a3'::uuid, 'staff@malabar.test', '00000000-0000-4000-8000-000000000003'::uuid)
    ) as l(id, email, cafeteria_id)
  loop
    insert into auth.users (
      instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
      raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
      confirmation_token, email_change, email_change_token_new, recovery_token
    )
    select instance_id, v_login.id, aud, role, v_login.email, encrypted_password, now(),
      raw_app_meta_data, '{}', now(), now(), '', '', '', ''
    from auth.users where email = 'staff@alnoor.test';
    insert into auth.identities (id, user_id, provider_id, identity_data, provider, last_sign_in_at, created_at, updated_at)
    values (
      gen_random_uuid(), v_login.id, v_login.id::text,
      jsonb_build_object('sub', v_login.id::text, 'email', v_login.email, 'email_verified', true),
      'email', now(), now(), now()
    );
    insert into public.staff_users (user_id, cafeteria_id, role) values (v_login.id, v_login.cafeteria_id, 'owner');
  end loop;
end
$$;
