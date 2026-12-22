# 2027 Fitness & Movement Tracker — Project Rules

## Codebase & Architecture
- Keep the codebase clean, modular, and easy to read.
- Use vanilla HTML, CSS, and modular JavaScript (`js/` namespace `window.FitnessApp`) plus Chart.js (v4 UMD); do not introduce heavy frameworks or unnecessary build steps.
- Keep the UI mobile-first with accessible 44px+ touch targets, fast 1-tap logging, and responsive desktop support.

## Security & Secrets
- **Never** hardcode secrets, API keys, sync passcodes, or personal Google Apps Script URLs directly into tracked files.
- Store the deployed Apps Script Web App URL, optional sync passcode, and user preferences strictly in browser `localStorage` via the in-app **Settings** modal (or gitignored local config files such as `config.local.js` / `.env`).

## Google Sheets Data Schema (3 Tabs)
1. `Weights`: `Date | Person | Exercise | Weight | Sets | Reps | Notes`
2. `Cardio`: `Date | Person | Activity | Duration_Min | Distance_Mi | Pace | Source | Notes`
3. `Supplemental`: `Date | Person | Activity | Duration_Min | Notes`

> Note: Google Apps Script Web Apps do not answer CORS `OPTIONS` preflights. Send `POST` payloads with `Content-Type: text/plain;charset=utf-8` containing JSON strings and parse `e.postData.contents` server-side.

## Git & Milestone Workflow
- After every completed milestone (**Setup**, **Backend Script**, **Logging UI**, **Dashboard Visuals**):
  1. Prompt the user to review the completed milestone.
  2. Once approved, stage all relevant files, commit with a clear, descriptive commit message, and push to GitHub.
