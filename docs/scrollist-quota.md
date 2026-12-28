# Scrollist search allowance

YouTube's search allowance is shared by an entire Google Cloud project and resets
at midnight Pacific time. The Worker reserves one search attempt on each
uncached topic/language lookup, before sending anything to YouTube. Cache hits
do not spend an allowance. Even failed upstream calls count, since YouTube may
charge them. A single SQLite-backed Durable Object per deployment's project
budget coordinates all Worker regions; reservations are atomic and survive
restarts.

In `wrangler.jsonc`, configure:

- `SCROLLIST_DAILY_SEARCH_LIMIT`: shared search attempts per day (production:
  90, preview: 10).
- `SCROLLIST_ACCOUNT_DAILY_SEARCH_LIMIT`: attempts per signed-in account per day
  (production: 20, preview: 5).

Choose budgets using the actual YouTube quota in Google Cloud Console. The
default split totals 100 searches if preview and production share a project;
if other services share that same project, reserve capacity for them too.
For separate projects, adjust each budget independently. Node fallback is
in-memory for local development only; use a separate development credential
and configure its limits (defaults: 100 shared, 20 per account).

If a limit is reached, new requests return HTTP 429; available cached results
remain usable. If the quota binding fails or is missing, new requests fail
closed with HTTP 503. The Wrangler migration provisions the SQLite Durable
Object when the configured Worker is deployed.

## Regression checks

Run `bun x vitest run tests/unit/scrollist-quota.test.ts` for admission and
Pacific-midnight reset behavior. Run `node tests/integration/scrollist-quota.mjs`
with installed Wrangler dependencies to verify concurrency and persistence in
the local Workers runtime. Neither test calls YouTube.
