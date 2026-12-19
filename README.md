# Christmas Dinner 2026

Family meal-plan page for Christmas Eve (Dec 24) and Christmas Day (Dec 25), with a comment box.

- **Live page:** https://rustonpanabaker.github.io/xmas-dinner-2026/
- **Hosting:** GitHub Pages, served from the `gh-pages` branch (static files, no build step).
- **Comments:** stored in the Google Sheet "Xmas 2026 Dinner – Comments"
  (columns `id | created_at | name | body | addressed`; sheet timezone is UTC so timestamps round-trip correctly — do not change it) behind a Google Apps Script
  web app (`apps-script/Code.gs`).

## Layout

| Path | Purpose |
|---|---|
| `content/content.json` | **The only file edited for plan changes** (menu, dish owners, roles, notes). Empty fields render as "TBD". |
| `index.html` | Page layout, styles and script. |
| `apps-script/Code.gs` | Comments backend. GET lists comments; POST adds one (honeypot, 30 s per-browser rate limit, length caps). |
| `robots.txt` | Blocks crawlers; the page also has `noindex`. |

## Update the plan

1. Edit `content/content.json` on `main`.
2. Deploy: `git push origin main` then `git push origin main:gh-pages`.
3. Live in about 1 minute. Comments are not affected.

## Manage comments

Comments are rows in the Google Sheet. Ask Claude (via the Google Sheets connector) to list,
summarize, delete a row, or tick `addressed` — or do it directly in the Sheet.
Rule: comments never change the plan automatically; Ruston approves every edit.

## Changing the Apps Script

Edit `apps-script/Code.gs`, paste it into the Apps Script project (script.google.com), then
Deploy → Manage deployments → edit → Version: New version. The `/exec` URL stays the same.
