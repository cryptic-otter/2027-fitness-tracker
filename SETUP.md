# Google Sheets Backend & Mobile Hosting Setup

This guide walks through connecting your **2027 Fitness & Movement Tracker** to your own private Google Sheet in about 5 minutes.

> **Privacy Note:** Never paste your Apps Script Web App URL or sync passcode into any tracked file in this repo. You will paste it directly into the app's **Settings** modal, where it is saved privately in your browser's `localStorage`.

---

## 1. Create the Google Sheet
1. Go to [sheets.google.com](https://sheets.google.com) and create a new blank spreadsheet (e.g., **2027 Fitness & Movement Tracker**).
2. In the top menu, click **Extensions → Apps Script**.

---

## 2. Install `Code.gs` and Create the 3 Tabs
1. Delete any placeholder code in the Apps Script editor (`Code.gs`).
2. Copy the full contents of [`backend/Code.gs`](./backend/Code.gs) and paste it into the editor.
3. Click the **Save** icon (or press `Ctrl + S`).
4. In the toolbar function dropdown at the top, select **`setupSheet`** and click **Run**.
   - The first time you run it, Google will ask you to authorize the script: click **Review permissions → Choose your Google account → Advanced → Go to ... (unsafe) → Allow**.
5. Switch back to your Google Sheet tab — you will now see 3 formatted tabs:
   - **`Weights`**: `Date | Person | Exercise | Weight | Sets | Reps | Notes`
   - **`Cardio`**: `Date | Person | Activity | Duration_Min | Distance_Mi | Pace | Source | Notes`
   - **`Supplemental`**: `Date | Person | Activity | Duration_Min | Notes`

---

## 3. Deploy as a Web App
1. In the Apps Script editor, click **Deploy → New deployment**.
2. Click the gear icon next to *Select type* and choose **Web app**.
3. Configure the deployment:
   - **Description:** `v1`
   - **Execute as:** `Me`
   - **Who has access:** `Anyone` *(required so your browser/phone can fetch & post without Google OAuth popups)*
4. Click **Deploy** and copy the **Web app URL** (it ends in `/exec`).

---

## 4. Connect Inside the Web App
1. Open the **2027 Fitness & Movement Tracker** in your browser.
2. Click the **Settings** (gear) icon.
3. Paste your **Web App URL** into the *Google Apps Script Web App URL* field.
4. Click **Test Connection** — you should see your spreadsheet name and current row counts.
5. Toggle **Demo Mode** **OFF**, pick your **Default Person on this device** (`Me` on your phone, `Her` on hers), and click **Save Settings**.

---

## 5. Optional: Add a Sync Passcode
If you want an extra layer of protection on top of your private Web App URL:
1. In the Apps Script editor, click **Project Settings** (gear icon in the left sidebar).
2. Scroll to **Script Properties → Add script property**:
   - **Property:** `SYNC_PASSCODE`
   - **Value:** any shared passphrase you both choose
3. Enter that same passcode in the **Optional Sync Passcode** field inside the web app's **Settings** modal on both phones.

---

## 6. Optional: Host on GitHub Pages for Your Phones
Because this app uses pure HTML/CSS/JS with no build step, GitHub Pages hosts it for free:
1. Open your GitHub repository → **Settings → Pages**.
2. Under **Build and deployment**, set **Source** to **Deploy from a branch**, pick **`main`** and folder **`/ (root)`**, and click **Save**.
3. Wait ~1 minute for your live URL (`https://<your-username>.github.io/2027-fitness-tracker/`).
4. Open that URL on both phones:
   - **iOS Safari:** Tap **Share → Add to Home Screen**
   - **Android Chrome:** Tap **⋮ → Add to Home screen / Install app**
5. Enter your Apps Script Web App URL once in **Settings** on each phone — it stays saved on the device!

---

## Troubleshooting
- **Edited `Code.gs` later?** Always go to **Deploy → Manage deployments → Edit (pencil) → Version: New version → Deploy** so your existing `/exec` URL picks up the changes.
- **Connection test fails?** Double-check that the URL ends in `/exec` (not `/dev`) and that **Who has access** is set to **Anyone**.
