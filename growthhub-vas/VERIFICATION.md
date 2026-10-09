# Verification Checklist

Run through this once you have Docker, Node, and the repo locally. This is
the "does it actually work" pass I couldn't do in the sandbox (no network
access there).

## 1. Install & compile
```bash
npm install
npm run build          # tsc -p tsconfig.json - catches any type errors first
```
If this fails, fix compile errors before moving on — don't skip to runtime testing on code that doesn't type-check.

## 2. Database
```bash
docker compose up -d
npm run migrate        # applies 001_init.sql, seeds the "AI Assistant" service row
```
Check: `psql` into the `growthhub` DB and confirm all 8 tables exist plus one row in `services`.

## 3. Unit tests
```bash
npm test
```
All 5 tests in `tests/subscribe.flow.test.ts` should pass — they're mocked at the repository boundary, so this doesn't need Postgres/Redis running.

## 4. Admin auth end-to-end
```bash
npx tsx scripts/seedAdmin.ts admin "a-strong-password"
npm run dev
curl -X POST localhost:3000/admin/auth/login -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"a-strong-password"}'
```
Should return `accessToken`, `refreshToken`, `role`. Use the `accessToken` as a Bearer token against `/admin/analytics/overview` — expect all-zero counts on a fresh DB.

## 5. USSD subscribe flow (with AI_PROVIDER=mock, no MTN credentials needed)
Since `MTNProvider.charge()` calls a fake `*.example.com` URL, it will fail
the fetch and return `outcome: "failed"` on a real attempt — **expected**
until you point it at a real aggregator. To exercise the flow without that
dependency, either:
- Temporarily stub `MTNProvider.charge` to return `{ outcome: "success" }`, or
- Wait until you have real (even sandbox) MTN aggregator credentials.

```bash
curl -X POST localhost:3000/ussd -d "sessionId=1&phoneNumber=233241234567&text="
curl -X POST localhost:3000/ussd -d "sessionId=1&phoneNumber=233241234567&text=1"
curl -X POST localhost:3000/ussd -d "sessionId=1&phoneNumber=233241234567&text=1*1"
curl -X POST localhost:3000/ussd -d "sessionId=1&phoneNumber=233241234567&text=1*1*1"
```
Each should return the next USSD screen; the last one attempts the actual subscribe + charge.

## 6. Daily batch (dry run)
```bash
npx tsx -e "import('./src/jobs/dailyMessageJob').then(m => m.runDailyMessageJob())"
```
With `AI_PROVIDER=mock`, this should enqueue an SMS job per active subscription without hitting any external API. Check the BullMQ `sms-send` queue (e.g. via a Redis GUI) for the enqueued jobs.

## 7. Admin dashboard
```bash
cd ../growthhub-admin
npm install && npm run dev
```
Log in with the seeded admin account, confirm the Overview page loads (even with all zeros), and that Subscribers/Content queue pages load without console errors.

## 8. Before touching real money
- Get the actual MTN aggregator API docs and rewrite `MTNProvider.charge()` / `verifyCallback()` to match their real request/response shape and signature scheme — the current implementation is a reasonable-guess placeholder, not validated against a real contract.
- Same for `smsGateway.ts` against your actual SMS provider.
- Load-test the daily batch job at realistic subscriber counts before going live — the architecture doc's 2-hour send-window target for 1M subscribers has not been benchmarked.
