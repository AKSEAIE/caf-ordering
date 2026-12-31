# Database

Postgres on Supabase. The rules that matter are enforced here, so they hold even if someone skips the pages and calls the API directly.

| Path | What's in it |
| --- | --- |
| `migrations/` | Every change to the database, applied in order. Add a new file rather than editing an old one. |
| `tests/` | pgTAP tests: who can read and change what, order statuses, records, sign-up and order limits |
| `seed.sql`, `seed_samples.sql` | Sample cafeterias and logins. **Local use only: never run them against a live database.** |
| `templates/` | The sign-in email |
| `config.jsonc` | Settings for the local copy |

```bash
npx supabase start          # start the local database
npx supabase migration up   # apply new migrations
npm run test:db             # run the tests
npm run gen:types           # update the TypeScript types after changing tables or functions
```
