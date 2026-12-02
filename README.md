# Social House Kitchen, Saco, Maine

Website for Social House Kitchen, 9 Beach Street, Saco, ME 04072. Built by [Real Easy Sites](https://getrealeasysites.com).

## Stack
Node 20+ · Express · SQLite (better-sqlite3 12.11.1). Server-rendered pages, no build step.

- `/` home · `/menu` · `/about` · `/contact` (hours, map, request form) · `/admin` dashboard
- `/order` and `/gift-cards` redirect to their Toast pickup ordering and e-gift card pages (editable in the dashboard).
- Menu and settings seed once from `data/menu.json` and `data/site.json`, then are edited in the dashboard.
- Live "Open now" badges run on Saco time from the saved hours. A "Closed today" switch overrides every badge and shows a banner; it turns itself off at midnight.
- Restaurant/Cafe + Menu + FAQ schema, sitemap, robots and llms.txt come from the same data, so the hours Google reads match the page.
- Facebook Page feed (facebook.com/socialhousekitch) lazy-loads on the homepage.

## Dashboard (`/admin`)
Password-only login. Tabs: **Requests** (status + delete), **Today** (closed-today switch, top banner, sold-out toggles), **Menu** (edit / add / remove, allergy + veg tags), **Hours & links**.

## Environment
| Var | Purpose |
| --- | --- |
| `ADMIN_PASSWORD` | Dashboard password (required) |
| `SESSION_SECRET` | Optional cookie signing secret |
| `DB_PATH` | SQLite path (use a persistent disk in production, e.g. `/var/data/shk.db`) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM`, `NOTIFY_EMAIL` | Optional email alert on new requests |

## Run
```
npm install
ADMIN_PASSWORD=yourpass npm start
```

Photos are Social House Kitchen's own (from their Facebook page), resized to WebP in `public/img/photos`. Logo cutouts in `public/img/brand`.
