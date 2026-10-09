# GrowthHub Console — Admin Dashboard

React + TypeScript + Vite admin dashboard for the GrowthHub VAS backend
(`growthhub-vas`). Covers UC-7 through UC-10: admin login, subscriber lookup,
content approval queue, and the analytics overview.

## Design notes

Matched to a reference screenshot of an actual MTN VAS aggregator portal:
warm bright top header bar (hamburger + title left, account icon only -
no search), white sidebar with a circular logo badge (ascending
signal-bars glyph, the GrowthHub mark) and icon+label nav items with a
colored left-border active state, a greeting header, and bold stat cards
with solid-color monogram badges (SUB / REV / SMS).

Pie/donut charts were tried and dropped entirely - with sparse real
subscriber data they degenerated into meaningless single-color shapes.
The 2x2 grid now uses bar charts for all four panels: Subscribers by
Category, Subscribers by Status, Day wise Revenue (7 days), and SMS
Delivery Status - all real data from GET /admin/analytics/overview and
GET /admin/analytics/daily, none of it decorative.

Colors and typography follow the reference's *format* without copying it
exactly: Roboto throughout, a warm amber header (--header-bg) and
coral-orange accent (--accent) instead of MTN's exact yellow/red.

## Setup

```bash
cp .env.example .env     # point VITE_API_BASE_URL at your running backend
npm install
npm run dev               # http://localhost:5173
```

Log in with the super_admin account created by
`growthhub-vas/scripts/seedAdmin.ts`.

## Pages

- `/login` — admin sign-in (JWT stored in localStorage)
- `/` — analytics overview (active/suspended/cancelled subscribers, revenue, SMS delivery health)
- `/users` — subscriber search (phone number or name)
- `/content` — pending content queue with approve/reject actions

## Known gaps

- Refresh-token rotation isn't implemented client-side yet — the access
  token just expires and the admin has to log in again (`JWT_ACCESS_TTL`, default 15m).
- No edit/delete on existing content drafts, only create + approve/reject.
- Analytics page is a single overview snapshot — no historical trend charts yet.
