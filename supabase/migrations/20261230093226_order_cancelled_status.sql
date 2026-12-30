-- An accepted order that falls through (customer not home, changed their mind).
-- On its own because Postgres can't use a new enum value in the transaction
-- that adds it.
alter type public.order_status add value 'cancelled';
