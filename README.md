# Cafeteria Ordering

[![Tests](https://github.com/AKSEAIE/caf-ordering/actions/workflows/tests.yml/badge.svg?branch=main)](https://github.com/AKSEAIE/caf-ordering/actions/workflows/tests.yml)

A commission-free ordering system for small UAE cafeterias, which today take most of their orders by phone. Customers order from a link or QR code. Staff handle link orders and phone calls on one live counter board, in their own language.

**Status:** pilot MVP. It runs locally and is not deployed yet.

<p>
  <img src="docs/images/home.png" width="24%" alt="My cafeterias: the customer's saved cafeterias and a QR scanner">
  <img src="docs/images/menu.png" width="24%" alt="A cafeteria's menu with one item in the cart">
  <img src="docs/images/order.png" width="24%" alt="An order being followed: sent, accepted, on the way, delivered">
  <img src="docs/images/menu-malayalam.png" width="24%" alt="The same menu in Malayalam">
</p>

<img src="docs/images/counter.png" alt="The counter board: a red alert for a new order, and columns for new, preparing and out for delivery">

Sample cafeterias and made-up customers.

## What it does

**Customers** (`/{cafeteria}`), in English, Arabic, Hindi and Malayalam
- Browse the menu, drop a map pin, and pay the rider in cash or by card machine. No account or app needed.
- Follow the order live, from accepted to delivered.
- Repeat orders are quick: the address and pin are remembered on the device.
- "My cafeterias" (`/`) keeps the cafeterias they have opened, with recent orders, "order again" and a QR scanner. It can be added to the phone's home screen. It never lists cafeterias they haven't opened.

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

## Where things are

| Folder | What's in it |
| --- | --- |
| `src/app` | The pages: customer (`[slug]`), `staff` and `admin` |
| `src/components` | The parts pages are built from, grouped by who uses them |
| `src/lib` | Rules and calculations, with unit tests beside them |
| `src/i18n`, `src/messages` | Language handling, and the text in each language |
| `src/proxy.ts` | Runs before every page: language, sign-in check and security policy |
| `supabase` | Database setup, access rules, tests and sample data ([guide](supabase/README.md)) |
| `docs` | [Deployment guide](docs/DEPLOY.md) and [design rules](docs/DESIGN.md) |
| `public` | App icons and food drawings |

## Design decisions

- **The database enforces the rules.** Row-level security keeps each cafeteria's orders separate, and a trigger rejects invalid status changes, such as skipping from new to delivered.
- **Prices are never trusted from the browser.** Orders are placed through Postgres functions that check each item and work out the total.
- **Strangers can send anything, so the database is ready for it.** It strips hidden characters, refuses oversized details, and limits link orders to 5 waiting per phone and 20 a minute per cafeteria.
- **Injected scripts don't run.** Every page has a strict content security policy with a one-time code, and the app keeps customers' details out of its error logs.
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
| Customer home | http://localhost:3000/ |
| Customer menu | http://localhost:3000/al-noor |
| Other sample menus | http://localhost:3000/karak-corner, http://localhost:3000/malabar-kitchen |
| Counter board | http://localhost:3000/staff |
| Admin | http://localhost:3000/admin |

Sign-up emails are caught locally at http://localhost:54324.

The sample logins are in `supabase/seed.sql`. They are for local use only: never run that file against a live database.

## Deploy

[docs/DEPLOY.md](docs/DEPLOY.md) goes through putting it online with Supabase, Vercel and an email service, step by step.

## Tests

```bash
npm run lint
npm run typecheck
npm test         # unit tests
npm run test:db  # database tests: access rules, status changes, counts
```

GitHub runs all of these, and a production build, on every push to `main` and every pull request.
