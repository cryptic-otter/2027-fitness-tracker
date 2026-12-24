# 2027 Fitness & Movement Tracker — User Guide

Welcome! This is a simple, everyday guide to logging workouts and checking your 2027 progress—no technical knowledge required.

> **Quick Tip Before You Start:**
> - **Demo Mode** (orange pill at the top) shows pretend sample workouts so you can practice clicking around safely.
> - Once your shared Google Sheet is connected in **Settings** (gear icon ⚙️) and **Demo Mode** is turned **OFF**, the pill turns green (**Live Sheet**) and everything you log saves automatically to your shared tracker!

---

## 1. Load Cardio Data from Your Samsung Galaxy Watch

Use this whenever you want to import your **Runs** and **Swims** straight from your watch without typing them in.

### Step A: Download Your Export from Samsung Health
1. Open the **Samsung Health** app on your phone.
2. Tap the **Menu (☰)** or **three dots (⋮)** → **Settings**.
3. Scroll down and tap **Download personal data** → **Download**.
4. Once downloaded, open your phone's **Files** app (or transfer the folder to your computer) and unzip/open the downloaded folder.
5. You will see dozens of files—**you only need ONE file**:
   - Look for **`com.samsung.shealth.exercise.<numbers>.csv`**
   - *(You can ignore all the other files like heart rate, sleep, or steps!)*

### Step B: Upload It Into the Tracker
1. Open the **2027 Movement Tracker** and make sure you are on **Log** → **🏃 Cardio**.
2. Tap the dashed upload box labeled **"Drop Watch Export (.GPX or .CSV) or Tap to Browse"**.
3. Pick your **`com.samsung.shealth.exercise.<numbers>.csv`** file.
4. The app automatically filters to **Runs & Swims** and selects your recent workouts:
   - Use the **Runs & Swims / All** toggle if you ever want to see walks or cycling too.
   - Use the timeframe dropdown (**Last 30 Days**, **2027**, **2026**, or **All Dates**) to narrow the list.
   - Make sure your name (**Me** or **Her**) is selected under **Person**.
5. **Save your workouts** in one of two ways:
   - **Log 1 workout at a time:** Pick a workout from the dropdown list → check that the auto-filled Date, Activity, Duration, Distance, and Pace look good → tap **Log Cardio Session**.
   - **Import several at once:** Tap the **⚡ Batch Import** button to save all new (unlogged) Runs & Swims in that timeframe in one tap!
   - *Don't worry about duplicates:* Workouts already saved in your tracker are marked **`[✓ Logged]`** and skipped automatically during Batch Import.

---

## 2. Manually Log Cardio

Great for treadmill runs, bike rides, or swims when you didn't wear your watch.

1. Tap **Log** (bottom bar on phone / top bar on computer) → **🏃 Cardio**.
2. Scroll past the watch upload box to **Workout Details**.
3. Select **Person** (**Me** or **Her**) and check the **Date** (defaults to today).
4. Pick the **Activity** (e.g., `Run`, `Treadmill Run`, `Swim`, `Cycling`, `Rowing`).
5. Leave **Source** on **Manual**.
6. Enter **Duration (min)** and **Distance (mi)**.
   - *Tip:* **Pace** calculates automatically as soon as you type both duration and distance (shown as `/mi` for runs and `/100m` for swims).
7. Add optional **Notes** (like *"Felt great"* or *"Rainy loop"*) and tap **Log Cardio Session**.

---

## 3. Manually Log Weights (Strength Training)

Designed to be fast at the gym between sets!

1. Tap **Log** → **🏋️ Weights**.
2. Select **Person** (**Me** or **Her**) and check the **Date**.
3. Tap **Exercise** and start typing (or pick from the suggested list, like `Squat`, `Bench Press`, `Deadlift`, `Hip Thrust`).
4. **Time-Saving Shortcut — "Copy Last Session":**
   - As soon as you pick an exercise, a small banner appears showing what you lifted last time (for example: *Last (2027-03-01): 235 lbs × 3×4*).
   - Tap **📋 Copy Last Session** to automatically fill in last time's Weight, Sets, Reps, and Notes—then just bump up the weight or reps!
5. Enter or adjust **Weight (lbs)**, **Sets**, **Reps**, and optional **Notes**.
6. Tap **Log Weight Set**. Your lift appears right below under **Recent Lifts**.

> **Bonus:** Logging any gym lifts on a day automatically counts toward your **30-Minute Daily Movement** goal (45 minutes of credit per gym day—even if you log 5 different exercises, it counts once per day).

---

## 4. Update Existing Values for Cardio

Made a typo in a run distance, forgot to add a note, or logged a workout twice? Because your **Google Sheet** stores all of your real data, fixing any past cardio entry takes 10 seconds:

1. Open your shared **2027 Fitness & Movement Tracker** spreadsheet in **Google Sheets** (phone app or computer browser).
2. Tap the **`Cardio`** tab at the bottom.
3. Find the workout row you want to fix.
4. Click or tap the cell you want to change and type the new value:
   - **Date:** Keep the format `YYYY-MM-DD` (for example, `2027-03-19`).
   - **Person:** Keep as `Me` or `Her`.
   - **Duration_Min / Distance_Mi:** Enter plain numbers (e.g., `42` or `4.5`).
   - **Pace:** Type like `9:20 /mi` or `2:15 /100m`.
   - **To remove a duplicate:** Right-click (or tap) the row number on the far left and choose **Delete row**.
5. Switch back to the **2027 Movement Tracker** app and tap the **Refresh icon (↻)** in the top-right corner. Your dashboard and recent list will update right away!

> *Important:* Never delete **Row 1** (the dark header row with column names like `Date`, `Person`, `Activity`).

---

## 5. Update Existing Values for Strength Training

Just like Cardio, you can fix any past weight, set, rep, or note directly in your Google Sheet:

1. Open your shared spreadsheet in **Google Sheets**.
2. Tap the **`Weights`** tab at the bottom.
3. Find the lift row you want to edit.
4. Update the cell (**Weight**, **Sets**, **Reps**, **Notes**, etc.) or delete the row if it was a duplicate.
   - **Spelling Tip:** Keep the exact same spelling for your exercise name (for example, always `Bench Press`, not `bench` on one row and `Bench Press` on another) so all your sessions stay grouped together on the **Strength Trends** chart!
5. Return to the **2027 Movement Tracker** app and tap the **Refresh icon (↻)** in the top-right corner to pull in your changes.

---

## 6. How to Use the 30-Minute Daily Movement Widget

This widget tracks your shared goal of moving for **at least 30 minutes a day** across the entire year (combining Cardio, Gym Weights, and Supplemental/Shared sessions like Walks & Yoga).

1. Tap **Dashboard** (bottom bar on phone / top bar on computer).
2. At the top of the **30-Minute Daily Movement** card, use the **3-way toggle**:
   - **Her** — Shows only her daily movement minutes (including `Both` activities).
   - **Me** — Shows only your daily movement minutes (including `Both` activities).
   - **Together** — Highlights days where **both of you individually hit 30+ minutes** on the same day!
3. Use the **Year dropdown** (`2027` or `2026`) if you want to look back at 2026 workouts.
4. **Reading the 4 Summary Tiles:**
   - **30-Min Days Hit:** Your running total for the year (e.g., `67 / 365`) with a progress bar.
   - **Current Streak:** How many days in a row you've hit 30+ minutes.
   - **Longest Streak:** Your best streak of the year so far.
   - **Total Active Time:** Total hours moved across the year.
5. **Reading & Tapping the Calendar Grid:**
   - **Gray square:** Rest day (0 minutes).
   - **Warm orange/brown square:** Partial movement (under 30 minutes).
   - **Light → Medium → Bright Green squares:** Goal hit! (`30–59 min`, `60–89 min`, `90+ min`).
   - **Tap any square** to see a full breakdown underneath showing the exact workouts logged on that day! *(Scroll left/right on your phone to see all 12 months.)*

---

## 7. How to Use the 2027 Race Prep Block Widget

Scroll down on the **Dashboard** to track your build-up to race day:

1. **Live Countdown Cards:**
   - Shows days and weeks remaining until **Philly Love Run** and **Chicago Half Marathon**, plus your current phase (*Training Block*, *Taper Phase*, *Race Week!*, or *Completed 🎉*).
   - **Need to change a race date or name?** Tap **Edit Dates** right on the card (this opens Settings), update the Race Name or Date, and tap **Save Settings**.
2. **Running Mileage Filter (`Me | Her | All`):**
   - Switch between your mileage, her mileage, or your combined running mileage!
   - *(This automatically counts any Cardio workout with "Run" in the name—Run, Treadmill Run, and Trail Run.)*
3. **Summary Stats & Monthly Bar Chart:**
   - Check **YTD Running Miles**, **Monthly Mileage**, **Runs Logged**, and **Avg Distance**.
   - Tap or hover over any orange bar on the **Monthly Mileage Chart** to see exact miles and number of runs for that month.

---

## 8. How to Use the Strength Trends Widget

At the bottom of the **Dashboard**, watch your main gym lifts get stronger over time:

1. Pick **Me** or **Her** in the top-right toggle of the card.
2. Open the **Exercise** dropdown to choose any lift you've logged (the number in parentheses shows how many sessions you've logged for that lift).
3. Switch between **3 progress views** using the **Metric** buttons:
   - **Weight:** Shows the weight you lifted each session (e.g., 185 lbs → 235 lbs).
   - **Est. 1RM:** Estimates the maximum weight you could lift for a single rep based on your weight and reps—great when your reps change from week to week!
   - **Volume:** Shows total pounds moved in that session (`Weight × Sets × Reps`).
4. **Summary Tiles & Line Chart:**
   - See your **Personal Best**, **Latest Session**, **Progression** (`+50 lbs` since your first session), and total **Sessions**.
   - **Tap or hover over any dot** on the purple line chart to see the exact `Weight × Sets × Reps`, estimated 1RM, total volume, and any notes you wrote that day!

---

## Quick Troubleshooting
- **Don't see a workout you just edited in Google Sheets?** Tap the **Refresh icon (↻)** in the top-right header.
- **Want your phone to default to your own name?** Tap **Settings (⚙️)** → change **Default Person (This Device)** to `Me` or `Her` → tap **Save Settings**.
- **Want custom nicknames instead of "Me" and "Her"?** Tap **Settings (⚙️)** → type your first names under **Display Name for "Me"** and **Display Name for "Her"** → tap **Save Settings**.
- **Want to use it like an app on your phone?** Open your GitHub Pages link in Safari (iPhone: **Share → Add to Home Screen**) or Chrome (Android: **⋮ → Add to Home screen**).
