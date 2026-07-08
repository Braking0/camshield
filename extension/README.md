# CamShield — Chrome Extension (Manifest V3)

Passive phishing protection in the browser. Every page you open is scanned via
the CamShield backend; the toolbar badge turns **green / amber / red**, dangerous
pages get a warning banner, and you can report a site in one click.

## What it does
- **Passive URL scanning** — on each page load, calls `POST /api/scan/url` and
  colours the toolbar badge (green = safe, amber = suspect, red = danger).
- **On-page warning** — injects a red banner on high-risk (phishing) pages.
- **One-click report** — the popup's "Signaler" button posts to `/api/reports`,
  feeding your crowd-sourced community blocklist.
- **Popup verdict** — risk ring, verdict, and the model's explanation for the
  current tab.

Reuses your existing endpoints — no backend changes needed.

## Install (developer mode)
1. Open `chrome://extensions`
2. Enable **Developer mode** (top-right)
3. Click **Load unpacked** and select this `extension/` folder
4. Pin the CamShield icon to your toolbar

## Configure & log in
1. Click the CamShield icon → the login form appears.
2. **Server address**: `http://localhost:8000/api` if the backend runs on this
   machine (default). Otherwise use `http://<backend-ip>:8000/api`.
3. Log in with any CamShield account (URL scanning only needs a normal user —
   analyst role is not required).

## Requirements
- The Django backend **and** the ML service must be running (the extension calls
  `/scan/url`, which needs the URL model). If the ML service is down you'll get a
  grey badge (unknown).
- For local use, run the stack with `docker compose up`.

## How the badge maps
| Badge | Meaning |
|-------|---------|
| green `OK` | Safe |
| amber `?`  | Suspect |
| red `!`    | Dangerous (phishing) — banner shown |
| grey       | Not analysed (internal page, or server/ML offline) |

## Files
- `manifest.json` — MV3 manifest
- `background.js` — service worker: scans tabs, sets the badge, handles JWT
- `content.js` / `content.css` — injects the warning banner on risky pages
- `popup.html` / `popup.js` / `popup.css` — verdict panel, login, report, settings
- `icons/` — toolbar icons
