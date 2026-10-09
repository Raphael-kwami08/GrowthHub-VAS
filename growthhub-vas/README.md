# GrowthHub AI Personal Assistant VAS — Backend

Node.js + TypeScript + Express implementation of the platform described in the
approved SRS/architecture doc. Covers: USSD subscribe/status/change-category/
unsubscribe, MTN billing (charge + async callback, behind a swappable
`BillingProvider` interface), a daily AI-content SMS batch, an admin API
(auth, users, content approval, analytics), and background jobs via BullMQ.

## Project layout

```
src/
  app.ts, server.ts        Express app + entrypoint
  config/env.ts            Validated environment config (zod)
  db/                       Postgres pool + SQL migrations
  modules/
    users/                  users table access
    services/               VAS product catalog (services table)
    subscriptions/          subscribe/status/change/cancel (UC-1,4,5,6)
    billing/                BillingService + BillingProvider abstraction
      providers/            BillingProvider interface, MTNProvider, factory
    content/                admin content CRUD + approval workflow (UC-9)
    ai/                     AI client (mock or OpenAI) + safety filtering
    sms/                    SMS gateway wrapper + sms_logs
    ussd/                   USSD session controller (UC-1,4,5,6)
    admin/                  JWT auth, role middleware, admin routes (UC-7,8,9,10)
  jobs/                     dailyMessageJob (UC-2), renewalJob (UC-11), cron scheduler
  queue/                    BullMQ queue + worker definitions
  middleware/               error handling helpers
scripts/
  migrate.ts                applies src/db/migrations/*.sql in order
  seedAdmin.ts              creates the first super_admin login
tests/
  subscribe.flow.test.ts    subscribe -> bill -> confirm flow + AI safety filter
```

## Local setup

This container has no network access, so dependencies could not be installed
or the test suite run here — do this on your machine:

```bash
docker compose up -d          # Postgres + Redis
cp .env.example .env          # fill in real MTN/SMS/AI credentials as you get them
npm install
npm run migrate               # applies src/db/migrations/001_init.sql, seeds the "AI Assistant" service row
npx tsx scripts/seedAdmin.ts admin "a-strong-password"
npm run dev                    # starts the API, scheduler, and workers together
npm test                       # runs the vitest suite (mocked, no live DB needed)
```

The API listens on `PORT` (default 3000):
- `POST /ussd` — USSD aggregator webhook
- `POST /sms/inbound` — inbound SMS webhook (on-demand advice, UC-3)
- `POST /billing/callback/mtn` — MTN billing callback webhook
- `POST /admin/auth/login`, and everything else under `/admin/*` (Bearer JWT)
- `GET /health`

## Design decisions carried over from the architecture doc

- **BillingProvider abstraction** (`src/modules/billing/providers/`): `MTNProvider`
  is the only implementation today. Adding a second telecom means writing a new
  class implementing the same interface and registering it in
  `providers/index.ts` — `BillingService`, `SubscriptionService`, and the
  renewal job never reference MTN directly.
- **Idempotent billing callbacks**: `billing_transactions.transaction_reference`
  is unique, and `markResolved` only transitions `initiated -> success/failed`
  once, so a duplicate MTN callback is a safe no-op.
- **Queue-backed SMS/billing**: the daily batch and renewal job enqueue work
  onto BullMQ rather than calling the SMS/MTN APIs inline, so a slow external
  call can't stall a USSD session (which typically times out in ~10-20s) or
  block the whole daily run.
- **AI provider is swappable and defaults to a mock**: with no `AI_API_KEY`
  configured, `AI_PROVIDER=mock` template content is used, so the whole
  platform (including the daily batch) is runnable and testable before AI
  credentials exist. Flip `AI_PROVIDER=openai` once a key is issued.
- **Content approval workflow**: the daily batch prefers a human-approved
  `content` row for the subscriber's category over a live AI call, falling
  back to AI generation only when nothing approved is scheduled — cheaper and
  more predictable at scale, per Part 11 of the original spec.
- **services table is the multi-tenant seam**: Money Tips / Football Updates /
  Student & Career Growth become new rows in `services` (and their own
  `content`), reusing every table, route, and job already built here.

## Known gaps / next increments

- `MTNProvider` still calls a placeholder `*.example.com` URL for airtime
  billing — Hubtel's Premium Billing product (subscribe-by-keyword,
  bill-on-delivery) is the likely real integration, but it works
  differently from a simple charge-then-deliver call (see
  `src/modules/billing/providers/BillingProvider.ts` comments once that
  integration starts - the abstraction may need to change shape, not just
  get real credentials dropped in).
- **SMS is now wired to Hubtel's real API** (`src/modules/sms/smsGateway.ts`)
  — confirmed request/response shape from Hubtel's own SDKs, not a guess.
  Set `HUBTEL_CLIENT_ID` / `HUBTEL_CLIENT_SECRET` / `HUBTEL_SENDER_ID` in
  `.env` once your Hubtel account and sender ID approval clear
  (`bo.hubtel.com/app/manage-business/programmable-keys`), and SMS sending
  should work for real with no further code changes.
- No React admin dashboard yet (backend API is ready for one — see the
  `/admin/*` routes above). *(Update: a first version now exists in the
  sibling `growthhub-admin` project.)*
- Add integration tests against a real (dockerized) Postgres for the
  repository layer once you can run `docker compose` locally; the current
  suite mocks at the repository boundary so it runs anywhere.
- See `VERIFICATION.md` for the step-by-step "does this actually work" pass
  to run locally.
