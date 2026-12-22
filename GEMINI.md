# 2027 Fitness & Movement Tracker — Project Guide & Rules

## Overview
A mobile-first, zero-build single-page web application for two partners (`Me` and `Her`) to log workouts and reflect on 2027 fitness & race goals, backed by Google Sheets via Google Apps Script (`backend/Code.gs`) with full local **Demo Mode** support.

## Codebase & Architecture
- Keep the codebase clean, modular, and easy to read.
- Use vanilla HTML5, CSS3, and modular JavaScript (`js/` namespace `window.FitnessApp`) plus Chart.js (v4 UMD via CDN); **do not** introduce heavy frameworks or unnecessary build steps.
- Load scripts with `<script defer>` (classic modular IIFEs attached to `window.FitnessApp`) so the app works both on **GitHub Pages** (`https://`) and directly when opened locally (`file://`) without CORS module errors.
- Keep the UI mobile-first with accessible **44px+ touch targets**, fast 1-tap logging, light/dark theme support (`:root` CSS variables), and responsive desktop support.

### Project File Map
- `index.html` — Single-page app shell (header, Demo Mode banner, Log & Dashboard views, bottom mobile nav, Settings modal, toast container).
- `css/styles.css` — Responsive light/dark design system, forms, segmented controls, heatmap calendar, race cards, and modal styles.
- `manifest.json` & `assets/icon.svg` — PWA manifest & icon for mobile "Add to Home Screen".
- `js/config.js` — App defaults (races, daily goal, gym credit, presets, `localStorage` keys).
- `js/demoData.js` — Deterministic Jan–Mar 2027 sample dataset across all 3 tabs.
- `js/storage.js` — `localStorage` persistence for settings, Demo Mode data, offline cache, local `YYYY-MM-DD` date helper, and partner display labels.
- `js/api.js` — Unified data client switching between Demo Mode and Google Apps Script (`GET` fetch/ping, `POST` append).
- `js/parsers.js` — Client-side watch export parsers for `.GPX` (Haversine distance + moving duration) and `.CSV` (Samsung Health preamble & exercise codes, Health Connect, Strava, generic workout CSVs).
- `js/logging.js` — 3 Quick-Log tabs: **Weights** (+ Copy Last Session), **Cardio** (watch uploader + manual fallback + live pace), and **Supplemental / Shared** (1-tap chips, preset durations, `Me / Her / Both`).
- `js/dashboard.js` — Reflection Dashboard: 365-day **30-Minute Daily Movement** heatmap (`Her | Me | Together`), **2027 Race Prep Block** (editable countdowns + Chart.js monthly mileage bar chart), and **Strength Trends** (Chart.js line chart for Weight / Est. 1RM / Volume).
- `js/settings.js` — Settings modal UI (Demo Mode toggle, Apps Script URL + Test Connection, optional sync passcode, device default person, partner display labels, theme, daily goal & gym credit, editable 2027 race dates).
- `js/app.js` — Bootstrap, navigation, state sync, and toast notifications.
- `backend/Code.gs` — Google Apps Script Web App (`setupSheet()`, `doGet`, `doPost` with `LockService`, optional `SYNC_PASSCODE` Script Property).
- `SETUP.md` — 5-minute setup instructions for Google Sheets deployment & GitHub Pages hosting.

## Domain Rules & Calculation Conventions
- **Daily Movement Goal (default 30 min):**
  - Sums `Cardio` (`durationMin`) + `Supplemental` (`durationMin`) + `Weights` session credit.
  - `Supplemental` entries tagged `Both` credit full minutes to **both** `Me` and `Her`.
  - `Weights` entries are grouped by `(date, person)` so logging multiple exercises in one gym session adds `gymDurationCredit` (default `45 min`, editable in Settings) **once** per gym day.
  - The **`Together`** heatmap filter marks a day as hit when **both `Me` and `Her` individually hit ≥ daily goal** on that date.
- **Dates:** Always use local `YYYY-MM-DD` strings (never UTC `.toISOString().slice(0, 10)`) to avoid off-by-one day shifts across timezones.
- **Canonical Sheet Values:** Always persist `Me`, `Her`, or `Both` in the `Person` column even when custom display nicknames are configured in Settings.

## Security & Secrets
- **Never** hardcode secrets, API keys, sync passcodes, or personal Google Apps Script URLs directly into tracked files.
- Store the deployed Apps Script Web App URL, optional sync passcode, and user preferences strictly in browser `localStorage` via the in-app **Settings** modal (or gitignored local config files such as `config.local.js` / `.env`).

## Google Sheets Data Schema (3 Tabs)
1. `Weights`: `Date | Person | Exercise | Weight | Sets | Reps | Notes`
2. `Cardio`: `Date | Person | Activity | Duration_Min | Distance_Mi | Pace | Source | Notes`
3. `Supplemental`: `Date | Person | Activity | Duration_Min | Notes`

> **CORS Note:** Google Apps Script Web Apps do not answer CORS `OPTIONS` preflights. Send `POST` payloads with `Content-Type: text/plain;charset=utf-8` containing JSON strings and parse `e.postData.contents` server-side.

## Git & Milestone Workflow
- After every completed milestone or significant feature update:
  1. Prompt the user to review the changes.
  2. Once approved, stage all relevant files, commit with a clear, descriptive commit message, and push to GitHub (`origin/main`).
