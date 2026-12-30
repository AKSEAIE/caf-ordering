-- The server's own role (admin page, worker logins). Supabase used to grant this
-- by itself; projects made since 2026 have to say it.
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant execute on all functions in schema public to service_role;
