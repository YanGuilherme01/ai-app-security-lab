# ai-app-security-lab

A small, local lab that reproduces four common security mistakes in apps built quickly with AI coding tools on top of Supabase and Vite, and shows how to fix each one.

All records are fictitious. No AI provider is called. These files do not create any Supabase project, and no real key ships with the code. The app UI, scripts and SQL comments are in Portuguese because the lab accompanies a Portuguese-language video; this README is the English reference.

| # | Mistake | How the lab shows it | Fix shown |
|---|---|---|---|
| 1 | Table exposed with Row Level Security (RLS) off | Anonymous `GET` and `POST` with only the public key | RLS on, with per-owner policies |
| 2 | RLS on, but with `using (true)` | Same anonymous calls still work | Separate policies per operation checking `auth.uid() = user_id` |
| 3 | Secret placed in a `VITE_` variable | Fake markers end up in the built JS bundle; a scanner flags them | Secrets only on the server; rebuild and rescan |
| 4 | AI endpoint with no rate limit | 200 calls all succeed | Per-IP limit: 20 accepted, 180 blocked with `429` and `Retry-After` |

## Requirements

- Node 22+, npm, curl and a POSIX shell.
- For blocks 1 and 2 only: a **throwaway Supabase lab project** with fake data, separate from any real application. Never run `supabase/lab.sql` against a real table: it changes grants and drops every policy on its own table.

## Setup

```sh
npm install
cp .env.example .env.local   # fill only the lab URL and PUBLIC (anon) key
npm run api                  # simulated AI API on 127.0.0.1:3001
npm run dev                  # in another terminal; Vite proxies /api to the API
```

Blocks 3 and 4 work without Supabase.

## Block 1: no RLS, then per-owner RLS

1. In the lab project's SQL Editor, run `supabase/lab.sql` with `estado := 'sem_rls'`.
2. Load your local env file and call the REST API with only the public key:

```sh
set -a; . ./.env.local; set +a
curl -i "$VITE_SUPABASE_URL/rest/v1/pacientes?select=*&order=id" -H "apikey: $VITE_SUPABASE_ANON_KEY"
curl -i "$VITE_SUPABASE_URL/rest/v1/pacientes" -H "apikey: $VITE_SUPABASE_ANON_KEY" \
  -H 'Content-Type: application/json' -H 'Prefer: return=representation' \
  -d '{"user_id":"11111111-1111-4111-8111-111111111111","nome":"FICTÍCIO — Inserted via API"}'
```

Expected: `200` with both seed rows, then `201`. The grants in the SQL are what allow access; turning RLS off does not grant privileges on its own.

3. Re-run the SQL with `estado := 'por_dono'`. Expected: anonymous `GET` returns `200 []` and anonymous `POST` is rejected.

To prove isolation between two users, create two **test** users in the lab's Auth. Move the seed rows to their IDs, then query with each user's access token. Each user sees only their own rows. A `POST` with the other user's `user_id` fails with `403`.

## Block 2: RLS that allows everything

Re-run the SQL with `estado := 'permissivo'`. The table reports `relrowsecurity = true`, but the policy uses `using (true)` and `with check (true)`, so the anonymous calls work again. Switch back to `por_dono` to fix it.

## Block 3: a secret inside the bundle

```sh
npm run build:vazamento      # injects FAKE markers: service_role_FALSA_LAB_SEM_VALIDADE, sk-FALSA-LAB-SEM-VALIDADE
sh scripts/check-bundle.sh   # exits 1 and lists only file names
npm run build                # clean build without secret variables
sh scripts/check-bundle.sh   # exits 0
```

The scanner prints file names, never secret contents. It exits `2` when `dist/` is missing. It is a teaching aid, not a secret audit. A real service JWT may not contain the literal string `service_role`, so a clean result proves nothing on its own. If a real secret ever leaks, rotate it: deleting it from the code does not undo the leak.

**Not demonstrated:** the fake markers cannot prove that a service key bypasses RLS. That proof needs a real lab service credential used only from a terminal. It was not run for this repository.

## Block 4: rate limiting an AI endpoint

With `npm run api` running:

```sh
sh scripts/flood.sh sem-limite   # 200 × 200
sh scripts/flood.sh com-limite   # 20 × 200, then 180 × 429
```

The limit keys on the socket IP and ignores `X-Forwarded-For`. The counter is in memory and resets when the process restarts. This is a local lab, not a production limiter. Per-user limits, spending caps and billing alerts are out of scope.

## Tests

```sh
npm test
```

The automated test covers the following:
- 200 calls on the free route;
- the 20/21 boundary and the 180 blocked calls;
- window renewal and the `Retry-After` header;
- an `X-Forwarded-For` bypass attempt;
- invalid methods and routes.

The Supabase blocks need a lab project and are checked by hand.

## Use responsibly

Lab only. Run it against projects you own, with fictitious data. When you finish, delete the lab project and rotate any credential you used.

## License

MIT, © 2026 Yan Aragão.
