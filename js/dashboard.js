/**
 * 2027 Reflection Dashboard:
 * 1. 30-Minute Daily Movement Tracker (GitHub-style 2027 Heatmap, Her/Me/Together, Streaks)
 * 2. 2027 Race Prep Block (Live Countdowns + Monthly Running Mileage Bar Chart)
 * 3. Strength Trends (Interactive Chart.js Line Chart with Exercise & Metric selectors)
 */
(function (global) {
  'use strict';

  const App = (global.FitnessApp = global.FitnessApp || {});

  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  const dashState = {
    heatmapFilter: 'Me', // 'Her' | 'Me' | 'Together'
    heatmapYear: 2027,
    selectedDate: null,
    mileageFilter: 'Me', // 'Me' | 'Her' | 'All'
    cardioPerson: 'All', // 'Me' | 'Her' | 'All'
    cardioActivity: 'ALL', // 'ALL' | activity name
    cardioYear: 'ALL', // 'ALL' | '2027' | '2026' | ...
    cardioMetric: 'distance', // 'distance' | 'duration' | 'sessions'
    cardioSearch: '',
    cardioLimit: 25,
    strengthPerson: 'Me',
    strengthExercise: '',
    strengthMetric: 'weight', // 'weight' | 'e1rm' | 'volume'
    charts: {
      mileage: null,
      cardio: null,
      strength: null,
    },
  };

  function getAvailableYears(data) {
    const years = new Set([2027, 2026]);
    const collect = (arr) => {
      (arr || []).forEach((row) => {
        const y = Number(String(row.date || '').slice(0, 4));
        if (y >= 2000 && y <= 2100) years.add(y);
      });
    };
    collect(data.weights);
    collect(data.cardio);
    collect(data.supplemental);
    return Array.from(years).sort((a, b) => b - a);
  }

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function toISODate(y, mZero, d) {
    return `${y}-${pad2(mZero + 1)}-${pad2(d)}`;
  }

  function parseISODate(iso) {
    const parts = String(iso || '').split('-').map(Number);
    if (parts.length !== 3 || parts.some(isNaN)) return null;
    return new Date(parts[0], parts[1] - 1, parts[2]);
  }

  function formatNiceDate(iso) {
    const d = parseISODate(iso);
    if (!d) return iso;
    return d.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }

  function isDarkMode() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark') return true;
    if (attr === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function getChartColors() {
    const dark = isDarkMode();
    return {
      text: dark ? '#cbd5e1' : '#475569',
      grid: dark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)',
      tooltipBg: dark ? '#0f172a' : '#0f172a',
    };
  }

  function destroyChart(key) {
    if (dashState.charts[key]) {
      dashState.charts[key].destroy();
      dashState.charts[key] = null;
    }
  }

  /* ==========================================================================
     1. 30-MINUTE DAILY MOVEMENT TRACKER & HEATMAP
     ========================================================================== */

  function buildPersonLedgers(data, settings, year) {
    const prefix = `${year}-`;
    const gymCredit = Number(settings.gymDurationCredit ?? 45);
    const ledgers = { Me: {}, Her: {} };

    function ensureDay(person, date) {
      if (!ledgers[person][date]) {
        ledgers[person][date] = { minutes: 0, items: [] };
      }
      return ledgers[person][date];
    }

    // Cardio entries
    (data.cardio || []).forEach((c) => {
      if (!c.date || !c.date.startsWith(prefix)) return;
      const person = c.person === 'Her' ? 'Her' : 'Me';
      const mins = Number(c.durationMin) || 0;
      if (mins <= 0) return;
      const day = ensureDay(person, c.date);
      day.minutes += mins;
      const distStr = c.distanceMi ? `, ${c.distanceMi} mi` : '';
      day.items.push(`${c.activity || 'Cardio'} (${mins}m${distStr})`);
    });

    // Supplemental entries (Both credits both Me and Her)
    (data.supplemental || []).forEach((s) => {
      if (!s.date || !s.date.startsWith(prefix)) return;
      const mins = Number(s.durationMin) || 0;
      if (mins <= 0) return;
      const targets = s.person === 'Both' ? ['Me', 'Her'] : [s.person === 'Her' ? 'Her' : 'Me'];
      targets.forEach((p) => {
        const day = ensureDay(p, s.date);
        day.minutes += mins;
        const sharedTag = s.person === 'Both' ? ' • Shared' : '';
        day.items.push(`${s.activity || 'Supplemental'} (${mins}m${sharedTag})`);
      });
    });

    // Weights entries: group by (person, date) so 1 gym session adds gymCredit once
    const gymDays = { Me: {}, Her: {} };
    (data.weights || []).forEach((w) => {
      if (!w.date || !w.date.startsWith(prefix)) return;
      const person = w.person === 'Her' ? 'Her' : 'Me';
      if (!gymDays[person][w.date]) gymDays[person][w.date] = [];
      if (w.exercise && !gymDays[person][w.date].includes(w.exercise)) {
        gymDays[person][w.date].push(w.exercise);
      }
    });

    ['Me', 'Her'].forEach((person) => {
      Object.keys(gymDays[person]).forEach((date) => {
        const lifts = gymDays[person][date];
        const day = ensureDay(person, date);
        if (gymCredit > 0) {
          day.minutes += gymCredit;
        }
        day.items.push(`Gym Weights: ${lifts.slice(0, 3).join(', ')}${lifts.length > 3 ? ' +' + (lifts.length - 3) : ''} (${gymCredit}m credit)`);
      });
    });

    return ledgers;
  }

  function getYearDays(year) {
    const days = [];
    const cur = new Date(year, 0, 1);
    while (cur.getFullYear() === year) {
      days.push(toISODate(year, cur.getMonth(), cur.getDate()));
      cur.setDate(cur.getDate() + 1);
    }
    return days;
  }

  function evaluateMovementYear(data, settings, year, filter) {
    const goal = Number(settings.dailyGoalMinutes || 30);
    const ledgers = buildPersonLedgers(data, settings, year);
    const allDays = getYearDays(year);

    const dayRecords = {};
    let daysHit = 0;
    let totalMinutes = 0;
    let longestStreak = 0;
    let runningStreak = 0;
    let latestLoggedDate = null;

    allDays.forEach((iso) => {
      const meDay = ledgers.Me[iso] || { minutes: 0, items: [] };
      const herDay = ledgers.Her[iso] || { minutes: 0, items: [] };

      let minutes = 0;
      let hit = false;
      let level = '0';

      if (filter === 'Me') {
        minutes = meDay.minutes;
        hit = minutes >= goal;
      } else if (filter === 'Her') {
        minutes = herDay.minutes;
        hit = minutes >= goal;
      } else {
        // Together: both Me and Her individually hit the daily movement goal
        hit = meDay.minutes >= goal && herDay.minutes >= goal;
        minutes = hit ? Math.min(meDay.minutes, herDay.minutes) : Math.max(meDay.minutes, herDay.minutes) > 0 ? Math.min(goal - 1, Math.round((meDay.minutes + herDay.minutes) / 2)) : 0;
      }

      if (hit) {
        daysHit += 1;
        runningStreak += 1;
        if (runningStreak > longestStreak) longestStreak = runningStreak;
        if (minutes >= goal + 60) level = '3';
        else if (minutes >= goal + 30) level = '2';
        else level = '1';
      } else {
        runningStreak = 0;
        if (minutes > 0) level = 'partial';
      }

      if (filter === 'Together') {
        totalMinutes += meDay.minutes + herDay.minutes;
        if (meDay.minutes > 0 || herDay.minutes > 0) latestLoggedDate = iso;
      } else {
        totalMinutes += minutes;
        if (minutes > 0) latestLoggedDate = iso;
      }

      dayRecords[iso] = {
        iso,
        minutes,
        meMinutes: meDay.minutes,
        herMinutes: herDay.minutes,
        meItems: meDay.items,
        herItems: herDay.items,
        hit,
        level,
      };
    });

    // Current streak: anchored to today if inside selected year and >= latestLoggedDate,
    // otherwise anchored to latestLoggedDate so Demo Mode / 2027 previews show active streak cleanly.
    const todayISO = App.Storage.getTodayISO();
    const todayInYear = todayISO.startsWith(`${year}-`) ? todayISO : null;
    let anchorISO = todayInYear || latestLoggedDate;
    if (todayInYear && latestLoggedDate && latestLoggedDate > todayInYear) {
      anchorISO = latestLoggedDate;
    }

    let currentStreak = 0;
    let streakAnchorLabel = 'No streak yet';
    if (anchorISO && dayRecords[anchorISO]) {
      let idx = allDays.indexOf(anchorISO);
      // Allow today to still be in progress if yesterday hit the goal
      if (idx > 0 && !dayRecords[allDays[idx]].hit && allDays[idx] === todayInYear && dayRecords[allDays[idx - 1]].hit) {
        idx -= 1;
      }
      if (idx >= 0 && dayRecords[allDays[idx]].hit) {
        streakAnchorLabel = `Through ${formatNiceDate(allDays[idx]).replace(/,\s*\d{4}$/, '')}`;
        while (idx >= 0 && dayRecords[allDays[idx]].hit) {
          currentStreak += 1;
          idx -= 1;
        }
      }
    }

    return {
      year,
      totalDays: allDays.length,
      allDays,
      dayRecords,
      daysHit,
      totalHours: Math.round((totalMinutes / 60) * 10) / 10,
      currentStreak,
      longestStreak,
      streakAnchorLabel,
      latestLoggedDate,
      goal,
    };
  }

  function renderDayDetailHTML(rec, filter, settings, goal) {
    if (!rec) {
      return '<div class="field-hint">Tap or click any square on the calendar to inspect that day\'s workouts.</div>';
    }
    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);
    const statusBadge = rec.hit
      ? `<span class="badge badge-accent">✓ ${goal}-Min Goal Hit</span>`
      : rec.minutes > 0
      ? `<span class="badge badge-race">Partial Movement</span>`
      : `<span class="badge">Rest Day</span>`;

    if (filter === 'Together') {
      const meList = rec.meItems.length ? rec.meItems.map((i) => `<li>${escapeHtml(i)}</li>`).join('') : '<li class="field-hint">No movement logged</li>';
      const herList = rec.herItems.length ? rec.herItems.map((i) => `<li>${escapeHtml(i)}</li>`).join('') : '<li class="field-hint">No movement logged</li>';
      return `
        <div class="day-detail-top">
          <strong>${escapeHtml(formatNiceDate(rec.iso))}</strong>
          ${statusBadge}
        </div>
        <div class="day-detail-cols">
          <div>
            <div class="day-detail-person">${escapeHtml(meLabel)}: <strong>${rec.meMinutes} min</strong> ${rec.meMinutes >= goal ? '✓' : ''}</div>
            <ul class="day-detail-list">${meList}</ul>
          </div>
          <div>
            <div class="day-detail-person">${escapeHtml(herLabel)}: <strong>${rec.herMinutes} min</strong> ${rec.herMinutes >= goal ? '✓' : ''}</div>
            <ul class="day-detail-list">${herList}</ul>
          </div>
        </div>
      `;
    }

    const items = filter === 'Her' ? rec.herItems : rec.meItems;
    const mins = filter === 'Her' ? rec.herMinutes : rec.meMinutes;
    const listHtml = items.length
      ? `<ul class="day-detail-list">${items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>`
      : '<div class="field-hint" style="margin-top:4px;">No workouts logged on this day.</div>';

    return `
      <div class="day-detail-top">
        <strong>${escapeHtml(formatNiceDate(rec.iso))} — ${mins} min</strong>
        ${statusBadge}
      </div>
      ${listHtml}
    `;
  }

  function renderMovementSection(data, settings) {
    const root = document.getElementById('dashboardMovementRoot');
    if (!root) return;

    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);
    const stats = evaluateMovementYear(data, settings, dashState.heatmapYear, dashState.heatmapFilter);
    const pct = Math.round((stats.daysHit / stats.totalDays) * 100);

    // Build 53-week grid starting on Sunday of week containing Jan 1
    const jan1 = new Date(stats.year, 0, 1);
    const startPad = jan1.getDay(); // 0=Sun..6=Sat
    const cells = [];
    for (let p = 0; p < startPad; p++) {
      cells.push({ pad: true });
    }
    stats.allDays.forEach((iso) => {
      cells.push({ pad: false, rec: stats.dayRecords[iso] });
    });

    const totalWeeks = Math.ceil(cells.length / 7);
    const monthLabels = new Array(totalWeeks).fill('');
    let lastMonthSeen = -1;
    for (let w = 0; w < totalWeeks; w++) {
      for (let d = 0; d < 7; d++) {
        const cell = cells[w * 7 + d];
        if (cell && !cell.pad) {
          const mIdx = Number(cell.rec.iso.slice(5, 7)) - 1;
          if (mIdx !== lastMonthSeen) {
            monthLabels[w] = MONTH_NAMES[mIdx];
            lastMonthSeen = mIdx;
          }
          break;
        }
      }
    }

    const activeDate =
      (dashState.selectedDate && stats.dayRecords[dashState.selectedDate] && dashState.selectedDate) ||
      stats.latestLoggedDate ||
      stats.allDays[0];
    dashState.selectedDate = activeDate;

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">${stats.goal}-Minute Daily Movement (${stats.year})</h2>
          <p class="card-subtitle">
            ${dashState.heatmapFilter === 'Together'
              ? `Days where both ${escapeHtml(meLabel)} &amp; ${escapeHtml(herLabel)} hit ≥ ${stats.goal} min.`
              : `Combined Cardio + Weights (${settings.gymDurationCredit ?? 45}m credit) + Supplemental.`}
          </p>
        </div>

        <div class="dash-controls-row">
          <div class="segmented is-compact" role="group" aria-label="Movement Person Filter">
            <button type="button" class="segmented-btn ${dashState.heatmapFilter === 'Her' ? 'is-active' : ''}" data-hm-filter="Her">${escapeHtml(herLabel)}</button>
            <button type="button" class="segmented-btn ${dashState.heatmapFilter === 'Me' ? 'is-active' : ''}" data-hm-filter="Me">${escapeHtml(meLabel)}</button>
            <button type="button" class="segmented-btn ${dashState.heatmapFilter === 'Together' ? 'is-active' : ''}" data-hm-filter="Together">Together</button>
          </div>
          <select id="heatmapYearSelect" class="select year-select" aria-label="Year">
            ${getAvailableYears(data)
              .map((y) => `<option value="${y}" ${dashState.heatmapYear === y ? 'selected' : ''}>${y}</option>`)
              .join('')}
          </select>
        </div>
      </div>

      <div class="stat-grid">
        <div class="stat-tile stat-tile-wide">
          <div class="stat-label">${stats.goal}-Min Days Hit</div>
          <div class="stat-value">${stats.daysHit} <span class="stat-denom">/ ${stats.totalDays}</span></div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <div class="stat-sub">${pct}% of ${stats.year} completed</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Current Streak</div>
          <div class="stat-value">${stats.currentStreak} <span class="stat-denom">days</span></div>
          <div class="stat-sub">${escapeHtml(stats.streakAnchorLabel)}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Longest Streak</div>
          <div class="stat-value">${stats.longestStreak} <span class="stat-denom">days</span></div>
          <div class="stat-sub">Best run in ${stats.year}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Total Active Time</div>
          <div class="stat-value">${stats.totalHours} <span class="stat-denom">hrs</span></div>
          <div class="stat-sub">${dashState.heatmapFilter === 'Together' ? 'Combined partner hours' : 'Logged in ' + stats.year}</div>
        </div>
      </div>

      <div class="heatmap-wrap">
        <div class="heatmap-scroll">
          <div class="heatmap-months" style="grid-template-columns: 28px repeat(${totalWeeks}, 13px);">
            <span></span>
            ${monthLabels.map((m) => `<span>${m}</span>`).join('')}
          </div>
          <div class="heatmap-body">
            <div class="heatmap-days" aria-hidden="true">
              <span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span>
            </div>
            <div class="heatmap-grid" id="heatmapGrid">
              ${cells
                .map((cell) => {
                  if (cell.pad) {
                    return '<span class="hm-cell is-empty-pad" aria-hidden="true"></span>';
                  }
                  const r = cell.rec;
                  const selectedCls = r.iso === activeDate ? ' is-selected' : '';
                  const title =
                    dashState.heatmapFilter === 'Together'
                      ? `${r.iso}: ${meLabel} ${r.meMinutes}m / ${herLabel} ${r.herMinutes}m`
                      : `${r.iso}: ${r.minutes} min`;
                  return `<button type="button" class="hm-cell${selectedCls}" data-date="${r.iso}" data-level="${r.level}" title="${escapeHtml(title)}" aria-label="${escapeHtml(title)}"></button>`;
                })
                .join('')}
            </div>
          </div>
        </div>

        <div class="heatmap-legend">
          <span>Tap any square for workout details</span>
          <div class="legend-swatches">
            <span>0m</span>
            <span class="legend-box" style="background:var(--hm-0)"></span>
            <span>&lt;${stats.goal}m</span>
            <span class="legend-box" style="background:var(--hm-partial)"></span>
            <span>${stats.goal}m+</span>
            <span class="legend-box" style="background:var(--hm-1)"></span>
            <span class="legend-box" style="background:var(--hm-2)"></span>
            <span class="legend-box" style="background:var(--hm-3)"></span>
            <span>90m+</span>
          </div>
        </div>

        <div id="heatmapDayDetail" class="day-detail-box">
          ${renderDayDetailHTML(stats.dayRecords[activeDate], dashState.heatmapFilter, settings, stats.goal)}
        </div>
      </div>
    `;

    root.querySelectorAll('[data-hm-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.heatmapFilter = btn.getAttribute('data-hm-filter');
        renderMovementSection(data, settings);
      });
    });

    root.querySelector('#heatmapYearSelect')?.addEventListener('change', (e) => {
      dashState.heatmapYear = Number(e.target.value) || 2027;
      dashState.selectedDate = null;
      renderMovementSection(data, settings);
    });

    root.querySelector('#heatmapGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.hm-cell[data-date]');
      if (!btn) return;
      const iso = btn.getAttribute('data-date');
      dashState.selectedDate = iso;
      root.querySelectorAll('.hm-cell.is-selected').forEach((el) => el.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      const box = root.querySelector('#heatmapDayDetail');
      if (box) {
        box.innerHTML = renderDayDetailHTML(stats.dayRecords[iso], dashState.heatmapFilter, settings, stats.goal);
      }
    });
  }

  /* ==========================================================================
     2. 2027 RACE PREP BLOCK & RUNNING MILEAGE CHART
     ========================================================================== */

  function computeCountdown(raceDateISO) {
    const target = parseISODate(raceDateISO);
    if (!target) return { days: 0, status: 'Set Date', sub: 'Edit in Settings' };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const diffDays = Math.round((target.getTime() - today.getTime()) / 86400000);

    if (diffDays > 0) {
      const weeks = Math.floor(diffDays / 7);
      const rem = diffDays % 7;
      const phase = diffDays <= 7 ? 'Race Week!' : diffDays <= 21 ? 'Taper Phase' : 'Training Block';
      return {
        days: diffDays,
        unit: diffDays === 1 ? 'Day Left' : 'Days Left',
        status: phase,
        sub: `${weeks}w ${rem}d out • ${formatNiceDate(raceDateISO)}`,
      };
    }
    if (diffDays === 0) {
      return { days: 'GO!', unit: 'Race Day', status: 'Race Day! 🎉', sub: formatNiceDate(raceDateISO) };
    }
    return {
      days: '✓',
      unit: 'Completed',
      status: 'Completed 🎉',
      sub: formatNiceDate(raceDateISO),
    };
  }

  function isRunningActivity(activity) {
    return String(activity || '').toLowerCase().includes('run');
  }

  function renderRacePrepSection(data, settings) {
    const root = document.getElementById('dashboardRaceRoot');
    if (!root) return;

    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);
    const races = (settings.races && settings.races.length ? settings.races : App.Config.DEFAULT_SETTINGS.races).slice(0, 2);
    const yearPrefix = `${dashState.heatmapYear}-`;

    const runs = (data.cardio || []).filter((c) => {
      if (!c.date || !c.date.startsWith(yearPrefix)) return false;
      if (!isRunningActivity(c.activity)) return false;
      if (dashState.mileageFilter === 'All') return true;
      return c.person === dashState.mileageFilter;
    });

    const monthlyMiles = new Array(12).fill(0);
    const monthlyRuns = new Array(12).fill(0);
    let ytdMiles = 0;

    runs.forEach((r) => {
      const mIdx = Number(r.date.slice(5, 7)) - 1;
      const mi = Number(r.distanceMi) || 0;
      ytdMiles += mi;
      if (mIdx >= 0 && mIdx < 12) {
        monthlyMiles[mIdx] += mi;
        monthlyRuns[mIdx] += 1;
      }
    });

    const roundedMonthly = monthlyMiles.map((m) => Math.round(m * 10) / 10);
    const ytdRounded = Math.round(ytdMiles * 10) / 10;
    const avgRun = runs.length ? Math.round((ytdMiles / runs.length) * 10) / 10 : 0;

    // Show current month (or latest active month with mileage if browsing 2027 in Demo Mode)
    const todayMonthIdx = new Date().getMonth();
    let displayMonthIdx = todayMonthIdx;
    if (roundedMonthly[displayMonthIdx] === 0) {
      for (let i = 11; i >= 0; i--) {
        if (roundedMonthly[i] > 0) {
          displayMonthIdx = i;
          break;
        }
      }
    }

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">2027 Race Prep Block</h2>
          <p class="card-subtitle">Live countdowns &amp; ${dashState.heatmapYear} running mileage summary.</p>
        </div>
        <div class="dash-controls-row">
          <div class="segmented is-compact" role="group" aria-label="Running Mileage Person Filter">
            <button type="button" class="segmented-btn ${dashState.mileageFilter === 'Me' ? 'is-active' : ''}" data-mile-filter="Me">${escapeHtml(meLabel)}</button>
            <button type="button" class="segmented-btn ${dashState.mileageFilter === 'Her' ? 'is-active' : ''}" data-mile-filter="Her">${escapeHtml(herLabel)}</button>
            <button type="button" class="segmented-btn ${dashState.mileageFilter === 'All' ? 'is-active' : ''}" data-mile-filter="All">All</button>
          </div>
          <button type="button" id="editRaceDatesBtn" class="btn btn-ghost">Edit Dates</button>
        </div>
      </div>

      <div class="race-grid">
        ${races
          .map((race) => {
            const cd = computeCountdown(race.date);
            return `
              <div class="race-card">
                <div>
                  <span class="badge badge-race">${escapeHtml(cd.status)}</span>
                  <div class="race-name">${escapeHtml(race.name)}</div>
                  <div class="entry-meta">${escapeHtml(cd.sub)}</div>
                </div>
                <div class="race-days">
                  <div class="race-days-num">${escapeHtml(cd.days)}</div>
                  <div class="race-days-unit">${escapeHtml(cd.unit)}</div>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>

      <div class="stat-grid" style="margin-top:14px;">
        <div class="stat-tile">
          <div class="stat-label">YTD Running Miles</div>
          <div class="stat-value" style="color:var(--race-strong);">${ytdRounded} <span class="stat-denom">mi</span></div>
          <div class="stat-sub">${dashState.heatmapYear} total</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">${MONTH_NAMES[displayMonthIdx]} Mileage</div>
          <div class="stat-value">${roundedMonthly[displayMonthIdx]} <span class="stat-denom">mi</span></div>
          <div class="stat-sub">${monthlyRuns[displayMonthIdx]} runs in ${MONTH_NAMES[displayMonthIdx]}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Runs Logged</div>
          <div class="stat-value">${runs.length}</div>
          <div class="stat-sub">Outdoor, Trail &amp; Treadmill</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Avg Distance</div>
          <div class="stat-value">${avgRun} <span class="stat-denom">mi</span></div>
          <div class="stat-sub">Per run session</div>
        </div>
      </div>

      <div class="chart-wrap" style="margin-top:16px;">
        <canvas id="monthlyMileageChart" aria-label="Monthly Running Mileage Chart"></canvas>
      </div>
    `;

    root.querySelectorAll('[data-mile-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.mileageFilter = btn.getAttribute('data-mile-filter');
        renderRacePrepSection(data, settings);
      });
    });

    root.querySelector('#editRaceDatesBtn')?.addEventListener('click', () => App.UI.openSettings());

    // Render Chart.js Monthly Mileage Bar Chart
    destroyChart('mileage');
    const canvas = document.getElementById('monthlyMileageChart');
    if (canvas && typeof global.Chart !== 'undefined') {
      const colors = getChartColors();
      dashState.charts.mileage = new global.Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: MONTH_NAMES,
          datasets: [
            {
              label: 'Miles',
              data: roundedMonthly,
              backgroundColor: 'rgba(249, 115, 22, 0.82)',
              hoverBackgroundColor: '#ea580c',
              borderRadius: 6,
              maxBarThickness: 34,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: colors.tooltipBg,
              callbacks: {
                label: (ctx) => {
                  const mIdx = ctx.dataIndex;
                  return `${ctx.parsed.y} mi (${monthlyRuns[mIdx]} runs)`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: colors.text, font: { size: 11, weight: '600' } },
            },
            y: {
              beginAtZero: true,
              grid: { color: colors.grid },
              ticks: {
                color: colors.text,
                callback: (v) => `${v} mi`,
              },
            },
          },
        },
      });
    }
  }

  /* ==========================================================================
     3. STRENGTH TRENDS (CHART.JS LINE CHART)
     ========================================================================== */

  function computeE1RM(weight, reps) {
    if (!weight || weight <= 0) return 0;
    if (!reps || reps <= 1) return Math.round(weight);
    return Math.round(weight * (1 + reps / 30));
  }

  function renderStrengthSection(data, settings) {
    const root = document.getElementById('dashboardStrengthRoot');
    if (!root) return;

    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);

    const personWeights = (data.weights || []).filter((w) => w.person === dashState.strengthPerson);

    // Count occurrences per exercise so default dropdown picks most-logged main lift
    const exCounts = {};
    personWeights.forEach((w) => {
      const name = String(w.exercise || '').trim();
      if (!name) return;
      exCounts[name] = (exCounts[name] || 0) + 1;
    });

    const exercises = Object.keys(exCounts).sort((a, b) => exCounts[b] - exCounts[a] || a.localeCompare(b));
    if (!exercises.includes(dashState.strengthExercise)) {
      dashState.strengthExercise = exercises[0] || '';
    }

    const sessions = personWeights
      .filter((w) => String(w.exercise || '').trim() === dashState.strengthExercise)
      .slice()
      .sort((a, b) => String(a.date || '').localeCompare(String(b.date || '')));

    const points = sessions.map((s) => {
      const w = Number(s.weight) || 0;
      const sets = Number(s.sets) || 0;
      const reps = Number(s.reps) || 0;
      return {
        date: s.date,
        weight: w,
        sets,
        reps,
        e1rm: computeE1RM(w, reps),
        volume: Math.round(w * sets * reps),
        notes: s.notes || '',
      };
    });

    const prPoint = points.reduce((best, p) => (!best || p.weight > best.weight ? p : best), null);
    const latestPoint = points[points.length - 1] || null;
    const firstPoint = points[0] || null;
    const weightDelta = latestPoint && firstPoint ? latestPoint.weight - firstPoint.weight : 0;

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">Strength Trends</h2>
          <p class="card-subtitle">Track weight, estimated 1RM, and session volume progression.</p>
        </div>

        <div class="segmented is-compact" role="group" aria-label="Strength Person Filter">
          <button type="button" class="segmented-btn ${dashState.strengthPerson === 'Me' ? 'is-active' : ''}" data-str-person="Me">${escapeHtml(meLabel)}</button>
          <button type="button" class="segmented-btn ${dashState.strengthPerson === 'Her' ? 'is-active' : ''}" data-str-person="Her">${escapeHtml(herLabel)}</button>
        </div>
      </div>

      ${
        exercises.length === 0
          ? `<p class="field-hint">No gym lifts logged yet for ${escapeHtml(App.Storage.formatPersonLabel(dashState.strengthPerson, settings))}. Log a workout in the Weights tab to see trends here.</p>`
          : `
        <div class="strength-toolbar">
          <label class="field" style="flex:1;min-width:180px;">
            <span class="field-label">Exercise</span>
            <select id="strengthExerciseSelect" class="select">
              ${exercises
                .map(
                  (ex) =>
                    `<option value="${escapeHtml(ex)}" ${ex === dashState.strengthExercise ? 'selected' : ''}>${escapeHtml(ex)} (${exCounts[ex]})</option>`
                )
                .join('')}
            </select>
          </label>

          <div class="field" style="flex:1;min-width:220px;">
            <span class="field-label">Metric</span>
            <div class="segmented is-compact" role="group" aria-label="Strength Metric">
              <button type="button" class="segmented-btn ${dashState.strengthMetric === 'weight' ? 'is-active' : ''}" data-str-metric="weight">Weight</button>
              <button type="button" class="segmented-btn ${dashState.strengthMetric === 'e1rm' ? 'is-active' : ''}" data-str-metric="e1rm">Est. 1RM</button>
              <button type="button" class="segmented-btn ${dashState.strengthMetric === 'volume' ? 'is-active' : ''}" data-str-metric="volume">Volume</button>
            </div>
          </div>
        </div>

        <div class="stat-grid" style="margin-top:12px;">
          <div class="stat-tile">
            <div class="stat-label">Personal Best</div>
            <div class="stat-value" style="color:var(--strength-strong);">${prPoint ? prPoint.weight : 0} <span class="stat-denom">lbs</span></div>
            <div class="stat-sub">${prPoint ? `${prPoint.sets}×${prPoint.reps} on ${prPoint.date}` : '—'}</div>
          </div>
          <div class="stat-tile">
            <div class="stat-label">Latest Session</div>
            <div class="stat-value">${latestPoint ? latestPoint.weight : 0} <span class="stat-denom">lbs</span></div>
            <div class="stat-sub">${latestPoint ? `${latestPoint.sets}×${latestPoint.reps} (${latestPoint.date})` : '—'}</div>
          </div>
          <div class="stat-tile">
            <div class="stat-label">Progression</div>
            <div class="stat-value">${weightDelta >= 0 ? '+' : ''}${weightDelta} <span class="stat-denom">lbs</span></div>
            <div class="stat-sub">${firstPoint ? `Since ${firstPoint.date}` : '—'}</div>
          </div>
          <div class="stat-tile">
            <div class="stat-label">Sessions</div>
            <div class="stat-value">${points.length}</div>
            <div class="stat-sub">Logged for ${escapeHtml(dashState.strengthExercise)}</div>
          </div>
        </div>

        <div class="chart-wrap" style="margin-top:16px;">
          <canvas id="strengthTrendChart" aria-label="Strength Progression Line Chart"></canvas>
        </div>
      `
      }
    `;

    root.querySelectorAll('[data-str-person]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.strengthPerson = btn.getAttribute('data-str-person');
        dashState.strengthExercise = '';
        renderStrengthSection(data, settings);
      });
    });

    root.querySelector('#strengthExerciseSelect')?.addEventListener('change', (e) => {
      dashState.strengthExercise = e.target.value;
      renderStrengthSection(data, settings);
    });

    root.querySelectorAll('[data-str-metric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.strengthMetric = btn.getAttribute('data-str-metric');
        renderStrengthSection(data, settings);
      });
    });

    // Render Chart.js Strength Line Chart
    destroyChart('strength');
    const canvas = document.getElementById('strengthTrendChart');
    if (canvas && points.length > 0 && typeof global.Chart !== 'undefined') {
      const colors = getChartColors();
      const metricLabels = {
        weight: 'Top Weight (lbs)',
        e1rm: 'Estimated 1RM (lbs)',
        volume: 'Total Volume (lbs)',
      };
      const series = points.map((p) => p[dashState.strengthMetric]);
      const ctx = canvas.getContext('2d');
      const gradient = ctx.createLinearGradient(0, 0, 0, 240);
      gradient.addColorStop(0, 'rgba(99, 102, 241, 0.28)');
      gradient.addColorStop(1, 'rgba(99, 102, 241, 0.01)');

      dashState.charts.strength = new global.Chart(ctx, {
        type: 'line',
        data: {
          labels: points.map((p) => p.date),
          datasets: [
            {
              label: metricLabels[dashState.strengthMetric],
              data: series,
              borderColor: '#6366f1',
              backgroundColor: gradient,
              fill: true,
              tension: 0.3,
              borderWidth: 3,
              pointRadius: 5,
              pointHoverRadius: 7,
              pointBackgroundColor: '#6366f1',
              pointBorderColor: '#ffffff',
              pointBorderWidth: 2,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: colors.tooltipBg,
              callbacks: {
                label: (context) => {
                  const p = points[context.dataIndex];
                  const lines = [
                    `${p.weight} lbs × ${p.sets}×${p.reps}`,
                    `Est. 1RM: ${p.e1rm} lbs • Volume: ${p.volume.toLocaleString()} lbs`,
                  ];
                  if (p.notes) lines.push(`Note: ${p.notes}`);
                  return lines;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: colors.text, maxRotation: 40, autoSkip: true },
            },
            y: {
              grid: { color: colors.grid },
              ticks: {
                color: colors.text,
                callback: (v) => `${Number(v).toLocaleString()} lbs`,
              },
            },
          },
        },
      });
    }
  }

  /* ==========================================================================
     2B. GENERAL CARDIO OVERVIEW & ALL-TIME HISTORY
     ========================================================================== */

  function renderGeneralCardioSection(data, settings) {
    const root = document.getElementById('dashboardCardioRoot');
    if (!root) return;

    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);
    const allCardio = (data.cardio || []).slice();

    // Available years from cardio rows (plus 2027/2026)
    const cardioYearsSet = new Set();
    allCardio.forEach((c) => {
      const y = String(c.date || '').slice(0, 4);
      if (/^\d{4}$/.test(y)) cardioYearsSet.add(y);
    });
    const cardioYears = Array.from(cardioYearsSet).sort((a, b) => b.localeCompare(a));

    // Activity counts (filtered by person + year)
    const baseFiltered = allCardio.filter((c) => {
      if (dashState.cardioPerson !== 'All' && c.person !== dashState.cardioPerson) return false;
      if (dashState.cardioYear !== 'ALL' && !String(c.date || '').startsWith(`${dashState.cardioYear}-`)) return false;
      return true;
    });

    const actCounts = {};
    baseFiltered.forEach((c) => {
      const act = String(c.activity || 'Other').trim() || 'Other';
      actCounts[act] = (actCounts[act] || 0) + 1;
    });
    const activities = Object.keys(actCounts).sort((a, b) => actCounts[b] - actCounts[a] || a.localeCompare(b));
    if (dashState.cardioActivity !== 'ALL' && !activities.includes(dashState.cardioActivity)) {
      dashState.cardioActivity = 'ALL';
    }

    const searchQ = dashState.cardioSearch.trim().toLowerCase();
    const filtered = baseFiltered
      .filter((c) => {
        if (dashState.cardioActivity !== 'ALL' && String(c.activity || 'Other').trim() !== dashState.cardioActivity) {
          return false;
        }
        if (searchQ) {
          const hay = `${c.date} ${c.activity} ${c.notes} ${c.source} ${c.person}`.toLowerCase();
          if (!hay.includes(searchQ)) return false;
        }
        return true;
      })
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    const totalSessions = filtered.length;
    const totalMiles = filtered.reduce((sum, c) => sum + (Number(c.distanceMi) || 0), 0);
    const totalMins = filtered.reduce((sum, c) => sum + (Number(c.durationMin) || 0), 0);
    const totalMilesRounded = Math.round(totalMiles * 10) / 10;
    const totalHoursRounded = Math.round((totalMins / 60) * 10) / 10;
    const avgMins = totalSessions ? Math.round((totalMins / totalSessions) * 10) / 10 : 0;
    const avgMiles = totalSessions ? Math.round((totalMiles / totalSessions) * 100) / 100 : 0;
    const isSwimView = dashState.cardioActivity.toLowerCase().includes('swim');
    const totalMeters = Math.round(totalMiles * 1609.344);

    // Chart buckets: by Year when All Time spans >1 year, else by Month (Jan-Dec)
    const yearsInFiltered = Array.from(
      new Set(filtered.map((c) => String(c.date || '').slice(0, 4)).filter((y) => /^\d{4}$/.test(y)))
    ).sort();

    const useYearlyBuckets = dashState.cardioYear === 'ALL' && yearsInFiltered.length > 1;
    let chartLabels = [];
    let chartValues = [];
    let chartCounts = [];

    if (useYearlyBuckets) {
      chartLabels = yearsInFiltered;
      const byYear = {};
      yearsInFiltered.forEach((y) => {
        byYear[y] = { distance: 0, duration: 0, sessions: 0 };
      });
      filtered.forEach((c) => {
        const y = String(c.date || '').slice(0, 4);
        if (!byYear[y]) return;
        byYear[y].distance += Number(c.distanceMi) || 0;
        byYear[y].duration += Number(c.durationMin) || 0;
        byYear[y].sessions += 1;
      });
      chartValues = yearsInFiltered.map((y) => Math.round(byYear[y][dashState.cardioMetric] * 10) / 10);
      chartCounts = yearsInFiltered.map((y) => byYear[y].sessions);
    } else {
      chartLabels = MONTH_NAMES;
      const byMonth = Array.from({ length: 12 }, () => ({ distance: 0, duration: 0, sessions: 0 }));
      filtered.forEach((c) => {
        const mIdx = Number(String(c.date || '').slice(5, 7)) - 1;
        if (mIdx < 0 || mIdx > 11) return;
        byMonth[mIdx].distance += Number(c.distanceMi) || 0;
        byMonth[mIdx].duration += Number(c.durationMin) || 0;
        byMonth[mIdx].sessions += 1;
      });
      chartValues = byMonth.map((m) => Math.round(m[dashState.cardioMetric] * 10) / 10);
      chartCounts = byMonth.map((m) => m.sessions);
    }

    const visibleRows = filtered.slice(0, dashState.cardioLimit);
    const hasMore = filtered.length > visibleRows.length;

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">General Cardio Tracker</h2>
          <p class="card-subtitle">View all uploaded Running, Swimming &amp; cardio workouts across any year.</p>
        </div>

        <div class="segmented is-compact" role="group" aria-label="General Cardio Person Filter">
          <button type="button" class="segmented-btn ${dashState.cardioPerson === 'Me' ? 'is-active' : ''}" data-gc-person="Me">${escapeHtml(meLabel)}</button>
          <button type="button" class="segmented-btn ${dashState.cardioPerson === 'Her' ? 'is-active' : ''}" data-gc-person="Her">${escapeHtml(herLabel)}</button>
          <button type="button" class="segmented-btn ${dashState.cardioPerson === 'All' ? 'is-active' : ''}" data-gc-person="All">All</button>
        </div>
      </div>

      <div class="cardio-toolbar">
        <label class="field" style="flex:1;min-width:150px;">
          <span class="field-label">Activity</span>
          <select id="gcActivitySelect" class="select">
            <option value="ALL" ${dashState.cardioActivity === 'ALL' ? 'selected' : ''}>All Cardio (${baseFiltered.length})</option>
            ${activities
              .map(
                (act) =>
                  `<option value="${escapeHtml(act)}" ${dashState.cardioActivity === act ? 'selected' : ''}>${escapeHtml(act)} (${actCounts[act]})</option>`
              )
              .join('')}
          </select>
        </label>

        <label class="field" style="min-width:125px;">
          <span class="field-label">Timeframe</span>
          <select id="gcYearSelect" class="select">
            <option value="ALL" ${dashState.cardioYear === 'ALL' ? 'selected' : ''}>All Time</option>
            ${cardioYears
              .map((y) => `<option value="${y}" ${dashState.cardioYear === y ? 'selected' : ''}>${y}</option>`)
              .join('')}
          </select>
        </label>

        <div class="field" style="flex:1;min-width:210px;">
          <span class="field-label">Chart Metric</span>
          <div class="segmented is-compact" role="group" aria-label="Cardio Chart Metric">
            <button type="button" class="segmented-btn ${dashState.cardioMetric === 'distance' ? 'is-active' : ''}" data-gc-metric="distance">Distance</button>
            <button type="button" class="segmented-btn ${dashState.cardioMetric === 'duration' ? 'is-active' : ''}" data-gc-metric="duration">Minutes</button>
            <button type="button" class="segmented-btn ${dashState.cardioMetric === 'sessions' ? 'is-active' : ''}" data-gc-metric="sessions">Sessions</button>
          </div>
        </div>
      </div>

      <div class="stat-grid" style="margin-top:12px;">
        <div class="stat-tile">
          <div class="stat-label">Workouts</div>
          <div class="stat-value" style="color:var(--cardio-strong);">${totalSessions.toLocaleString()}</div>
          <div class="stat-sub">${dashState.cardioYear === 'ALL' ? 'All time' : dashState.cardioYear}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Total Distance</div>
          <div class="stat-value">${totalMilesRounded.toLocaleString()} <span class="stat-denom">mi</span></div>
          <div class="stat-sub">${isSwimView ? `${totalMeters.toLocaleString()} m total` : `${avgMiles} mi avg`}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Total Time</div>
          <div class="stat-value">${totalHoursRounded.toLocaleString()} <span class="stat-denom">hrs</span></div>
          <div class="stat-sub">${Math.round(totalMins).toLocaleString()} total mins</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Avg Session</div>
          <div class="stat-value">${avgMins} <span class="stat-denom">min</span></div>
          <div class="stat-sub">${useYearlyBuckets ? 'Grouped by year below' : 'Grouped by month below'}</div>
        </div>
      </div>

      ${
        totalSessions > 0
          ? `<div class="chart-wrap" style="margin-top:16px;">
               <canvas id="generalCardioChart" aria-label="General Cardio History Chart"></canvas>
             </div>`
          : ''
      }

      <div class="recent-block">
        <div class="cardio-log-header">
          <span class="recent-header" style="margin:0;">Workout Log (${filtered.length.toLocaleString()})</span>
          <input
            type="search"
            id="gcSearchInput"
            class="input cardio-search-input"
            placeholder="Search date, activity, or notes..."
            value="${escapeHtml(dashState.cardioSearch)}"
          />
        </div>

        <div class="entry-list">
          ${
            visibleRows.length === 0
              ? '<div class="field-hint">No cardio workouts match these filters yet.</div>'
              : visibleRows
                  .map((c) => {
                    const isSwim = String(c.activity || '').toLowerCase().includes('swim');
                    const distText = c.distanceMi
                      ? isSwim
                        ? `${Math.round(c.distanceMi * 1609.344).toLocaleString()} m (${c.distanceMi} mi)`
                        : `${c.distanceMi} mi`
                      : '';
                    return `
                      <div class="entry-item">
                        <div class="entry-main">
                          <div class="entry-title">
                            ${escapeHtml(c.activity)}${distText ? ' — ' + escapeHtml(distText) : ''} (${c.durationMin} min)
                          </div>
                          <div class="entry-meta">
                            ${escapeHtml(c.date)} • ${escapeHtml(App.Storage.formatPersonLabel(c.person, settings))}${c.pace ? ' • ' + escapeHtml(c.pace) : ''}${c.notes ? ' • ' + escapeHtml(c.notes) : ''}
                          </div>
                        </div>
                        <span class="badge ${c.source === 'Watch' ? 'badge-cardio' : ''}">${c.source === 'Watch' ? '⌚ Watch' : 'Manual'}</span>
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>

        ${
          hasMore
            ? `<div class="cardio-more-row">
                 <button type="button" id="gcShowMoreBtn" class="btn btn-secondary">Show 25 More (${visibleRows.length} of ${filtered.length})</button>
                 <button type="button" id="gcShowAllBtn" class="btn btn-ghost">Show All (${filtered.length})</button>
               </div>`
            : ''
        }
      </div>
    `;

    root.querySelectorAll('[data-gc-person]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.cardioPerson = btn.getAttribute('data-gc-person');
        dashState.cardioLimit = 25;
        renderGeneralCardioSection(data, settings);
      });
    });

    root.querySelector('#gcActivitySelect')?.addEventListener('change', (e) => {
      dashState.cardioActivity = e.target.value;
      dashState.cardioLimit = 25;
      renderGeneralCardioSection(data, settings);
    });

    root.querySelector('#gcYearSelect')?.addEventListener('change', (e) => {
      dashState.cardioYear = e.target.value;
      dashState.cardioLimit = 25;
      renderGeneralCardioSection(data, settings);
    });

    root.querySelectorAll('[data-gc-metric]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.cardioMetric = btn.getAttribute('data-gc-metric');
        renderGeneralCardioSection(data, settings);
      });
    });

    root.querySelector('#gcSearchInput')?.addEventListener('input', (e) => {
      dashState.cardioSearch = e.target.value;
      dashState.cardioLimit = 25;
      renderGeneralCardioSection(data, settings);
      const nextInput = root.querySelector('#gcSearchInput');
      if (nextInput) {
        nextInput.focus();
        nextInput.setSelectionRange(nextInput.value.length, nextInput.value.length);
      }
    });

    root.querySelector('#gcShowMoreBtn')?.addEventListener('click', () => {
      dashState.cardioLimit += 25;
      renderGeneralCardioSection(data, settings);
    });

    root.querySelector('#gcShowAllBtn')?.addEventListener('click', () => {
      dashState.cardioLimit = filtered.length;
      renderGeneralCardioSection(data, settings);
    });

    destroyChart('cardio');
    const canvas = document.getElementById('generalCardioChart');
    if (canvas && totalSessions > 0 && typeof global.Chart !== 'undefined') {
      const colors = getChartColors();
      const unitMap = { distance: ' mi', duration: ' min', sessions: ' workouts' };
      const unit = unitMap[dashState.cardioMetric] || '';

      dashState.charts.cardio = new global.Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: chartLabels,
          datasets: [
            {
              label: dashState.cardioMetric,
              data: chartValues,
              backgroundColor: 'rgba(14, 165, 233, 0.82)',
              hoverBackgroundColor: '#0284c7',
              borderRadius: 6,
              maxBarThickness: 38,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { display: false },
            tooltip: {
              backgroundColor: colors.tooltipBg,
              callbacks: {
                label: (ctx) => {
                  const idx = ctx.dataIndex;
                  const val = ctx.parsed.y;
                  if (dashState.cardioMetric === 'sessions') {
                    return `${val} workouts`;
                  }
                  return `${val.toLocaleString()}${unit} (${chartCounts[idx]} workouts)`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: colors.text, font: { size: 11, weight: '600' } },
            },
            y: {
              beginAtZero: true,
              grid: { color: colors.grid },
              ticks: {
                color: colors.text,
                callback: (v) => `${Number(v).toLocaleString()}${dashState.cardioMetric === 'sessions' ? '' : unit}`,
              },
            },
          },
        },
      });
    }
  }

  function render(data, settings) {
    renderMovementSection(data, settings);
    renderRacePrepSection(data, settings);
    renderGeneralCardioSection(data, settings);
    renderStrengthSection(data, settings);
  }

  App.Dashboard = {
    render,
  };
})(window);
