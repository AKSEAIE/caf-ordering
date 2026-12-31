# Putting the app online

Three free accounts: **Supabase** (database and sign-in), **Vercel** (the website)
and **Brevo** (sends the sign-up emails). Do the steps in order.

## Know this first

- **Vercel's free Hobby plan is for personal, non-commercial use only.** A demo or
  portfolio piece is fine. Once a real cafeteria takes orders on it, or anyone pays
  you for it, move to the Pro plan or another host. Nothing in the app has to change.
- **Supabase's free plan pauses a project after about a week with little activity.**
  Daily orders keep it awake. If it pauses, every page fails until you press
  Restore in the dashboard.
- **Supabase's free plan has no backups.** Step 8 shows how to make your own.

Limits change: check [Vercel's fair use rules](https://vercel.com/docs/limits/fair-use-guidelines)
and [Supabase's pricing](https://supabase.com/pricing) when you sign up.

## 1. Make the Supabase project

1. At [supabase.com](https://supabase.com), create a new project on the Free plan.
2. Region: **South Asia (Mumbai)**. The website is set to run in Mumbai too
   (`vercel.json`), because every page talks to the database several times. If you
   choose another region, change `vercel.json` to match.
3. Let it generate a database password. Save it in your password manager.

## 2. Create the tables

In a terminal, in the project folder:

```powershell
npx supabase login
npx supabase link
npx supabase db push --remote --dry-run
npx supabase db push --remote
```

`link` asks which project; pick the new one. The dry run only lists what would be
created.

Never add `--include-seed`: the seed file has sample logins whose passwords are
public on GitHub.

## 3. Set up sign-in

In the Supabase dashboard, under **Authentication**:

1. **Sign In / Providers → Email**: keep **Confirm email** on, and set the minimum
   password length to 8. Without Confirm email, anyone could register the admin's
   address and get into `/admin`.
2. **Users → Add user**: create your admin login with your own email and a strong
   password, and tick **Auto Confirm User**.

## 4. Connect the email service

Supabase's built-in email only reaches members of your own Supabase team, and only
a couple of messages an hour. Real owners can't sign up until this step is done.

1. Create a free account at [brevo.com](https://www.brevo.com). Add and verify a
   sender address. Your own domain is best: mail sent from a Gmail address through
   another service often lands in spam.
2. In Brevo's SMTP settings, create an SMTP key.
3. In Supabase, **Authentication → Emails → SMTP Settings**, turn on custom SMTP and
   enter the host, port, login and key that Brevo shows, plus your sender address.
4. Under **Templates**, paste all of `supabase/templates/sign-in-link.html` into both
   **Confirm signup** and **Magic link**, with the subject `Your sign-in link`.
   Sign-up does not work with the standard templates.

## 5. Put the website on Vercel

1. At [vercel.com](https://vercel.com), sign in with GitHub, choose **Add New →
   Project** and import `caf-ordering`. Leave the build settings alone.
2. Add these environment variables before pressing Deploy. The first three are in
   Supabase under **Project Settings → API Keys** (the URL is under **Data API**).

| Name | Value |
| --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | The project URL, `https://….supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | The publishable key |
| `SUPABASE_SECRET_KEY` | The secret key. It opens everything: never share it or commit it |
| `ADMIN_EMAIL` | The admin email from step 3 |

3. Deploy. If one is missing, the build stops and names it. After changing a
   variable, redeploy, or the site keeps the old value.

## 6. Tell Supabase the web address

In **Authentication → URL Configuration**, set **Site URL** to the live address, such
as `https://caf-ordering.vercel.app`, with no slash at the end. The emailed links are
built from it.

QR codes use the project's main Vercel address. With your own domain, also set
`NEXT_PUBLIC_SITE_URL` to it in Vercel and redeploy. **Do this before printing any QR
poster**, because a printed code can't be changed.

## 7. Try it

1. Sign in at `/admin`.
2. In a private window, sign up at `/staff/signup` with a different email. Check that
   the email arrives and its button opens your live site.
3. Create a cafeteria, add an item and open it.
4. Order from a phone using the QR code, not Wi-Fi if you can. Check that the alarm
   rings on the counter, and that the phone's order page updates when you accept.
5. Add a worker and sign in as them.
6. On an iPhone, scan a cafeteria's QR code with the normal camera, then tap Share and
   **Add to Home Screen**. Open the new icon: that cafeteria should already be in the
   list. Then test **Scan a QR code** inside the app. Neither can be tested before the
   site is online.

## 8. Back up

Weekly at least, and always before step 9:

```powershell
npx supabase db dump --remote --data-only -f backups/data.sql
```

Rename the file with the date. It holds customers' names, phone numbers and
addresses, so keep it private. Git ignores the `backups` folder.

## 9. Later changes

Pushing to `main` updates the website by itself. If a change adds a file to
`supabase/migrations`, run `npx supabase db push --remote` first, then push.

## If something is wrong

| What you see | Likely cause |
| --- | --- |
| Menus say "This page couldn’t load" | The Supabase project is paused, or its URL or key is wrong |
| The build stops with "Missing environment variables" | Step 5 |
| No sign-up email | Step 4. See **Logs → Auth** in Supabase |
| The emailed link opens `localhost` | Step 6, Site URL |
| The admin login says the email or password is wrong | `ADMIN_EMAIL` doesn't match the user from step 3 |
