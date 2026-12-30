# Cafeteria Ordering

A commission-free ordering system for small UAE cafeterias, which today take most of their orders by phone. Customers order from a link or QR code. Staff handle link orders and phone calls on one live counter board, in their own language.

**Status:** pilot MVP. It runs locally and is not deployed yet.

## What it does

**Customers** (`/{cafeteria}`), in English and Arabic
- Browse the menu, drop a map pin, and pay the rider in cash or by card machine. No account or app needed.
- Follow the order live, from accepted to delivered.
- Repeat orders are quick: the address and pin are remembered on the device.

**Counter staff** (`/staff`), in English, Malayalam, Hindi and Urdu
- Three-column board (New, Preparing, Out for delivery) that updates in real time.
- An alarm and red banner that repeat until each link order is accepted.
- Daily record book, like the paper one: cash and card totals, every order, closing the day, and a download for Excel.
- Phone-order screen that recognises regular callers, fills in their address and can repeat their last order.

**New clients** (`/staff/signup`)
- Create their own account and cafeteria from an emailed link, with no approval step. The same link covers a forgotten password.
- A new cafeteria starts closed. The owner adds the menu, prints the QR poster and opens it.

**Owners** (`/staff/menu`), in the staff languages
- Add, edit, delete and mark items sold out; open and close for link orders; change the cafeteria's details.
- Give workers their own login name and password, reset it, or remove them.

**Admin** (`/admin`)
- Everything an owner can do, for every cafeteria, plus staff logins and who counts as an owner.
- Printable QR poster.
- Daily link vs phone counts, with the link share that decides whether the pilot is working.

## Stack

Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4, Supabase (Postgres, Auth, Realtime), next-intl, Leaflet, Vitest and pgTAP.

## Design decisions

- **The database enforces the rules.** Row-level security keeps each cafeteria's orders separate, and a trigger rejects invalid status changes, such as skipping from new to delivered.
- **Prices are never trusted from the browser.** Orders are placed through Postgres functions that check each item and work out the total.
- **Customers need no login.** Each order has a long random token, used both to read it and to receive its live updates.
- **Staff can only change an order's status.** Owners can also edit their own menu and settings. Row policies and column-level grants enforce both in the database, not only in the pages.
- **Email comes before the password at sign-up.** The password is chosen after the emailed link is opened, so nobody can prepare an account on someone else's address.
- **Right-to-left is built in.** Arabic and Urdu mirror the whole layout, and a test fails if any language is missing a string.

## Run it locally

You need Node.js and Docker.

```bash
npm install
npx supabase start          # applies the migrations and sample data
cp .env.example .env.local  # fill in the keys from `npx supabase status`
npm run dev
```

Set `ADMIN_EMAIL=admin@caf.test` in `.env.local` to use the sample admin login.

| Page | URL |
| --- | --- |
| Customer menu | http://localhost:3000/al-noor |
| Counter board | http://localhost:3000/staff |
| Admin | http://localhost:3000/admin |

Sign-up emails are caught locally at http://localhost:54324.

The sample logins are in `supabase/seed.sql`. They are for local use only: never run that file against a live database.

## Before going live

- Keep **Confirm email** on in Supabase Auth. The admin is recognised by email address, so without it anyone could register that address.
- Connect an email service (SMTP) in Supabase, and paste `supabase/templates/sign-in-link.html` into both the "Confirm signup" and "Magic link" templates.
- Set the Supabase site URL and `NEXT_PUBLIC_SITE_URL` to the live address.

## Tests

```bash
npm run lint
npm run typecheck
npm test         # unit tests
npm run test:db  # database tests: access rules, status changes, counts
```
