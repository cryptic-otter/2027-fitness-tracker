# How the 2027 Fitness & Movement Tracker Works

This guide explains how every piece of the **2027 Fitness & Movement Tracker** fits together—from clicking a button on your phone or uploading your Samsung Watch export, all the way to your Google Sheet and 2027 Reflection Dashboard.

---

## 1. The Big Picture

The app is a **zero-build, mobile-first single-page web application (SPA)** written in plain HTML, CSS, and modular JavaScript (+ Chart.js for graphs). Because there is no build step or server to host, GitHub Pages serves the files for free, and your private **Google Sheet** acts as the database through a small Google Apps Script Web App.

```mermaid
flowchart LR
    subgraph Phone["Your Phone / Browser"]
        UI["Quick-Log UI\n(Weights • Cardio • 1-Tap)"]
        Parser["Client-Side Watch Parser\n(Samsung CSV & GPX)"]
        Dash["2027 Reflection Dashboard\n(Heatmap • Races • Strength)"]
        Local["Browser localStorage\n(Settings, Demo Data, Offline Cache)"]
    end

    subgraph Cloud["Your Private Google Account"]
        GAS["Google Apps Script\n(backend/Code.gs)"]
        Sheet[("Google Sheet\n• Weights\n• Cardio\n• Supplemental")]
    end

    Parser --> UI
    UI --> Local
    UI -- "POST (append row)" --> GAS
    GAS -- "GET (all rows JSON)" --> Dash
    GAS <--> Sheet
    Local <--> Dash
```

### Demo Mode vs. Live Mode
- **Demo Mode (ON by default):** All reads and writes go to your browser's `localStorage` using the sample Jan–Mar 2027 dataset (`js/demoData.js`). Nothing leaves your device, and you can reset sample data anytime in **Settings**.
- **Live Mode (Demo Mode OFF):** Reads and writes sync directly with your Google Sheet via your deployed Apps Script Web App URL (also saved privately in `localStorage`—never committed to Git). A local cache is also kept in `localStorage` so the app stays responsive.

---

## 2. How the Codebase Is Organized

All JavaScript modules attach to a single global namespace (`window.FitnessApp`) and load via `<script defer>` in `index.html`. This keeps the code clean and modular while allowing the app to run **both** on GitHub Pages (`https://`) and by double-clicking `index.html` locally (`file://`).

| File | Responsibility |
| :--- | :--- |
| `index.html` | Single-page shell: sticky header, Demo banner, Log view (3 sub-tabs), Dashboard view, mobile bottom nav, Settings modal, toast container. |
| `css/styles.css` | Light/dark theme CSS variables (`:root`), mobile-first 44px+ touch targets, segmented controls, heatmap grid, race cards, and modal styles. |
| `manifest.json` & `assets/icon.svg` | PWA metadata & icon so iOS/Android phones can "Add to Home Screen" like a native app. |
| `js/config.js` | Default settings (Philly Love Run & Chicago Half Marathon dates, 30-min daily goal, 45-min weights credit, core lifts, activity presets). |
| `js/demoData.js` | Deterministic Jan–Mar 2027 sample workouts across all 3 tabs for testing without a Google Sheet. |
| `js/storage.js` | Wraps `localStorage` reads/writes for settings, Demo Mode data, offline cache, timezone-safe local dates (`YYYY-MM-DD`), and partner display labels (`Me` / `Her`). |
| `js/api.js` | Unified data client (`fetchAllData`, `appendEntry`, `testConnection`) that transparently switches between Demo Mode and Google Apps Script. |
| `js/parsers.js` | Zero-dependency browser parser for Samsung Health `.csv` exports, Health Connect/Strava `.csv` files, and `.gpx` GPS tracks. |
| `js/logging.js` | Controls all 3 Quick-Log tabs: Gym Weights (+ Copy Last Session), Cardio (+ Watch upload, filter, duplicate check & batch import), and 1-Tap Supplemental/Shared. |
| `js/dashboard.js` | Aggregates all 3 tabs into the 365-day Movement Heatmap, Race Prep countdowns & Monthly Mileage bar chart, and Strength Trends line chart. |
| `js/settings.js` | Renders and saves the Settings modal (Demo Mode, Apps Script URL + Test Connection, optional passcode, device default person, display nicknames, theme, race dates). |
| `js/app.js` | Bootstraps the app on load, switches views/tabs, coordinates data refresh, and displays toast notifications. |
| `backend/Code.gs` | Google Apps Script pasted into your Google Sheet (`setupSheet`, `doGet`, `doPost`). |

---

## 3. How Each Logging Flow Works

### A. Gym Weights (Manual + "Copy Last Session")
1. Pick `Me` or `Her` (defaults to the **Default Person** configured on that phone in Settings).
2. Type or choose an exercise (autocomplete combines core lifts + any custom exercise you've ever logged).
3. As you type, `js/logging.js` searches your loaded `Weights` history for the most recent entry matching `(Person, Exercise)` and previews it inline (e.g., *Last (2027-03-01): 235 lbs × 3×4*).
4. Tapping **📋 Copy Last Session** fills Weight, Sets, Reps, and Notes in one tap so you can bump the weight/reps and hit **Log Weight Set**.

### B. Cardio (Samsung Watch CSV / GPX Upload + Manual Fallback)
Everything runs **100% locally in your browser** inside `js/parsers.js`—your raw watch file is never uploaded to any third-party server.

#### Uploading Samsung Health (`com.samsung.shealth.exercise.<timestamp>.csv`)
Out of the ~48 CSVs in a Samsung Health export zip, **only `com.samsung.shealth.exercise.<timestamp>.csv` is needed**. Here is what `js/parsers.js` does when you drop it in:
1. **Skips Samsung's metadata preamble:** Line 1 of Samsung CSVs is metadata (`com.samsung.shealth.exercise,7014003,18`); the parser detects the real header row on line 2.
2. **Reads exact Samsung columns:** Explicitly prioritizes `com.samsung.health.exercise.exercise_type`, `com.samsung.health.exercise.distance`, `com.samsung.health.exercise.duration`, `com.samsung.health.exercise.start_time`, and `com.samsung.health.exercise.time_offset` (ignoring blank `activity_type` and hill-only `incline_distance` columns).
3. **Fixes UTC timezone drift:** Samsung saves `start_time` in UTC with a separate `time_offset` (`UTC-0500` / `UTC-0400`). The parser applies that offset so an evening workout never lands on the next calendar day.
4. **Converts units & workout codes:**
   - Exercise codes: `1002` → `Run`, `14001` → `Swim`, `15001` → `Treadmill Run`, `1001` → `Walk`, `11007` → `Cycling`.
   - Duration: milliseconds ÷ `60,000` → minutes.
   - Distance: meters ÷ `1,609.344` → miles.
   - Pace: calculated automatically as `M:SS /mi` for Runs and `M:SS /100m` for Swims (with exact pool meters noted in `Notes`).
5. **Filters & prevents duplicates:**
   - Defaults to **Runs & Swims** (hiding 1,000+ auto-detected walks unless you switch to **All**).
   - Lets you filter by **Last 30 Days**, **2027**, **2026**, or **All Dates**.
   - Flags sessions already in your Sheet as `[✓ Logged]` (matching date, person, activity, duration, and distance).
   - You can either pick one workout to review & log individually, or tap **⚡ Batch Import** to import all unlogged Runs & Swims in one go.

#### Uploading GPX Files (`.gpx`)
`js/parsers.js` reads `<trkseg>` / `<trkpt>` GPS coordinates with the browser's built-in `DOMParser`, computes mileage with the **Haversine great-circle formula** (filtering GPS teleport spikes), sums moving time across track segments, and computes pace.

### C. Supplemental / Shared (1-Tap)
- Choose **Me | Her | Both**, tap an activity chip (`Walk`, `Yoga`, `At-Home Strength`, `Stretching`, `Mobility`, `Core`, `Pilates`, `Hike`, or `Other`), and tap a preset duration (`15m`, `30m`, `45m`, `60m`).
- The submit button dynamically mirrors your exact selection (e.g., **`Log 30m Walk (Both)`**) for confident 1-tap logging.

---

## 4. How Google Sheets Sync & Security Work

### The 3-Tab Spreadsheet Schema
Running `setupSheet()` once inside Apps Script creates these exact tabs:
1. **`Weights`**: `Date | Person | Exercise | Weight | Sets | Reps | Notes`
2. **`Cardio`**: `Date | Person | Activity | Duration_Min | Distance_Mi | Pace | Source | Notes`
3. **`Supplemental`**: `Date | Person | Activity | Duration_Min | Notes`

> Even if you set custom display nicknames in Settings (e.g., your real first names), the Sheet always stores canonical **`Me`**, **`Her`**, or **`Both`** in the `Person` column so filters and charts never break if you rename labels later.

### Under-the-Hood Technical Details
- **Avoiding CORS errors:** Google Apps Script Web Apps do not answer browser `OPTIONS` preflight requests. To work cleanly from GitHub Pages, `js/api.js` sends `POST` requests with `Content-Type: text/plain;charset=utf-8` containing a JSON string, and `Code.gs` parses `JSON.parse(e.postData.contents)`.
- **Preventing write collisions:** `doPost()` wraps every append inside `LockService.getScriptLock()` so if you and your girlfriend hit Submit at the exact same second, both rows write cleanly in order without overwriting each other.
- **Preserving formatting:** `Code.gs` forces text format (`@`) on the `Date` and `Pace` cells so Google Sheets won't turn `"9:12 /mi"` or `"2027-03-28"` into weird date/time serial values.
- **Privacy & Secrets:**
  - Your Apps Script Web App URL and optional `SYNC_PASSCODE` live **only** in your phone/browser `localStorage`.
  - `.gitignore` ignores `*.csv`, `*.gpx`, `.env`, and `config.local.js` so personal health exports and secrets are never pushed to GitHub.

---

## 5. How the Reflection Dashboard Calculates Your Stats

### 1. 30-Minute Daily Movement Heatmap (`Her | Me | Together`)
For every calendar day in the selected year (365 days in 2027), `js/dashboard.js` builds separate daily ledgers for `Me` and `Her`:
- **Cardio:** Adds `durationMin` to that person's day.
- **Supplemental:** Adds `durationMin` to `Me`, `Her`, or **both** `Me` and `Her` when `Person = Both`.
- **Weights:** Groups all lifts on the same `(Date, Person)` into one gym session and adds your configurable **Weights Session Credit** (default **45 min**) **once** per gym day—so logging 5 exercises in one workout counts as 45 minutes, not 225.
- **Heatmap colors:**
  - Gray: `0 min`
  - Warm tint: `1–29 min` (partial movement—distinct from hitting the goal)
  - Light / Medium / Deep Emerald: `30–59 min`, `60–89 min`, `90+ min` (daily goal hit!)
- **`Together` filter:** Highlights a day as hit when **both `Me` and `Her` individually hit ≥ 30 minutes** on that date. Clicking any square shows both partners' workouts side-by-side.

### 2. 2027 Race Prep Block
- **Live Countdowns:** Reads your editable race names & dates from Settings (defaults: **Philly Love Run — Mar 28, 2027** and **Chicago Half Marathon — Jun 6, 2027**) and calculates exact days/weeks remaining plus training phase (`Training Block`, `Taper Phase`, `Race Week!`, `Completed 🎉`).
- **Running Mileage:** Filters `Cardio` entries whose activity contains `"run"` (`Run`, `Treadmill Run`, `Trail Run`), sums YTD miles and run count, and plots all 12 months in a Chart.js bar chart.

### 3. Strength Trends
- Filter by `Me` or `Her`, pick any logged lift from the dropdown, and toggle between 3 metrics on the Chart.js line chart:
  - **Weight:** Top working weight logged (`lbs`)
  - **Est. 1RM:** Epley estimated 1-rep max — `Weight × (1 + Reps / 30)`
  - **Volume:** Total session tonnage — `Weight × Sets × Reps`

---

## 6. Your Day-to-Day 2027 Workflow

1. **One-time setup (5 min):** Follow `SETUP.md` to deploy `backend/Code.gs` on your Google Sheet, enable GitHub Pages, and "Add to Home Screen" on both phones. Set **Default Person** to `Me` on your phone and `Her` on hers.
2. **At the gym:** Open the app → **Weights** → pick your lift → tap **Copy Last Session** → adjust weight/reps → tap **Log Weight Set**.
3. **After a walk, yoga, or stretch together:** Open **Shared / 1-Tap** → tap `Both` + `Walk` + `30m` → tap **Log 30m Walk (Both)**.
4. **Weekly or after runs/swims:** Export from Samsung Health → drop `com.samsung.shealth.exercise.<timestamp>.csv` into **Cardio** → review your newest Runs & Swims → tap **Log Cardio Session** or **Batch Import**.
5. **Sunday reflection:** Switch to **Dashboard** to check your 30-min streak, race countdowns, monthly mileage build, and lifting PRs!
