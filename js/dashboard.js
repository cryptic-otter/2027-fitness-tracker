/**
 * Modular 4-Tab Dashboard Renderer:
 * - Home: All-activity 30-Minute Daily Movement Heatmap
 * - Running: Running Heatmap, Progress Graphics, Monthly Distance & Frequency,
 *            Pace vs. Distance Scatterplot, Elevation Analysis, Running Cardio Tracker
 * - Swimming: Swimming Heatmap + Swimming Cardio Tracker
 * - Lifting: Lifting Heatmap + Strength Trends
 */
(function (global) {
  'use strict';

  const App = (global.FitnessApp = global.FitnessApp || {});

  const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  function getActivePaletteId() {
    return document.documentElement.getAttribute('data-palette') || (App.State.settings && App.State.settings.colorScheme) || 'slate-banana';
  }

  const dashState = {
    // Overall (All Activity)
    homeFilter: 'Me', // 'Her' | 'Me' | 'Together'
    homeYear: 2027,
    homeSelectedDate: null,
    overallCountPerson: 'All', // 'Me' | 'Her' | 'All'

    // Running Tab
    runPerson: 'All', // 'Me' | 'Her' | 'All'
    runHeatmapYear: null,
    runHeatmapSelectedDate: null,
    runProgressYear: null,
    runScatterDist: 'ALL', // 'ALL' | '<5' | '5-8' | '8-12' | '12-16' | '16+'
    runElevMode: 'monthly', // 'monthly' | 'scatter'

    // Swimming Tab
    swimPerson: 'All', // 'Me' | 'Her' | 'All'
    swimHeatmapYear: null,
    swimHeatmapSelectedDate: null,
    swimTrackerMetric: 'distance',
    swimTrackerSearch: '',
    swimTrackerLimit: 25,

    // Lifting Tab
    liftHeatmapFilter: 'Me', // 'Her' | 'Me' | 'Together'
    liftHeatmapYear: null,
    liftHeatmapSelectedDate: null,
    strengthPerson: 'Me',
    strengthExercise: '',
    strengthMetric: 'weight', // 'weight' | 'e1rm' | 'volume'

    // Shared month-range slider states (keyed by widget id)
    ranges: {},

    charts: {
      overallActivityDays: null,
      runCumulative: null,
      runMonthlyFreq: null,
      runScatter: null,
      runElevation: null,
      runTracker: null,
      swimTracker: null,
      strength: null,
    },
  };

  /* ==========================================================================
     Shared Utilities
     ========================================================================== */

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

  function formatPaceMinSec(paceMinPerMi) {
    if (!isFinite(paceMinPerMi) || paceMinPerMi <= 0) return '—';
    let m = Math.floor(paceMinPerMi);
    let s = Math.round((paceMinPerMi - m) * 60);
    if (s === 60) {
      m += 1;
      s = 0;
    }
    return `${m}:${pad2(s)} /mi`;
  }

  function isDarkMode() {
    const attr = document.documentElement.getAttribute('data-theme');
    if (attr === 'dark') return true;
    if (attr === 'light') return false;
    return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
  }

  function getChartColors() {
    const dark = isDarkMode();
    const palette = getActivePaletteId();

    if (palette === 'indigo-magenta') {
      return {
        text: dark ? '#d5d6f0' : '#17183b',
        grid: dark ? 'rgba(252, 252, 252, 0.12)' : 'rgba(23, 24, 59, 0.1)',
        tooltipBg: '#17183b',
        primaryBar: dark ? 'rgba(224, 82, 207, 0.86)' : 'rgba(161, 22, 146, 0.86)',
        primaryHover: dark ? '#f08be4' : '#a11692',
        secondaryLine: dark ? '#fcfcfc' : '#17183b',
        elevBar: dark ? 'rgba(199, 125, 255, 0.82)' : 'rgba(23, 24, 59, 0.82)',
        elevHover: dark ? '#e052cf' : '#17183b',
        swimBar: dark ? 'rgba(240, 139, 228, 0.84)' : 'rgba(161, 22, 146, 0.78)',
        swimHover: dark ? '#fcfcfc' : '#17183b',
        strengthLine: dark ? '#f08be4' : '#a11692',
        strengthFillTop: dark ? 'rgba(224, 82, 207, 0.30)' : 'rgba(161, 22, 146, 0.22)',
        strengthFillBot: dark ? 'rgba(224, 82, 207, 0.01)' : 'rgba(161, 22, 146, 0.01)',
        pointBorder: dark ? '#17183b' : '#fcfcfc',
        yearPalette: dark
          ? ['#f08be4', '#fcfcfc', '#b695ff', '#a11692', '#8f93e8', '#ffd1f8']
          : ['#a11692', '#17183b', '#6d39a8', '#c94ab8', '#42468a', '#7c1a71'],
      };
    }

    if (palette === 'emerald-sky') {
      return {
        text: dark ? '#c2e6ef' : '#0f2a33',
        grid: dark ? 'rgba(2, 169, 234, 0.16)' : 'rgba(2, 169, 234, 0.12)',
        tooltipBg: '#0b222c',
        primaryBar: 'rgba(6, 214, 160, 0.86)',
        primaryHover: '#06d6a0',
        secondaryLine: '#02a9ea',
        elevBar: 'rgba(2, 169, 234, 0.84)',
        elevHover: '#02a9ea',
        swimBar: 'rgba(2, 169, 234, 0.88)',
        swimHover: '#06d6a0',
        strengthLine: '#06d6a0',
        strengthFillTop: 'rgba(6, 214, 160, 0.30)',
        strengthFillBot: 'rgba(6, 214, 160, 0.01)',
        pointBorder: dark ? '#102630' : '#fffeff',
        yearPalette: dark
          ? ['#06d6a0', '#02a9ea', '#7ff0d1', '#67d3ff', '#28b899', '#fffeff']
          : ['#06d6a0', '#02a9ea', '#048a67', '#0275a6', '#10b981', '#0ea5e9'],
      };
    }

    // Default: slate-banana (#efea5a, #254441, #a7e2e3)
    return {
      text: dark ? '#b5d6d6' : '#254441',
      grid: dark ? 'rgba(167, 226, 227, 0.14)' : 'rgba(37, 68, 65, 0.1)',
      tooltipBg: '#172b29',
      primaryBar: dark ? 'rgba(239, 234, 90, 0.88)' : 'rgba(37, 68, 65, 0.88)',
      primaryHover: dark ? '#efea5a' : '#254441',
      secondaryLine: dark ? '#a7e2e3' : '#358e91',
      elevBar: dark ? 'rgba(167, 226, 227, 0.85)' : 'rgba(53, 142, 145, 0.82)',
      elevHover: dark ? '#a7e2e3' : '#254441',
      swimBar: dark ? 'rgba(167, 226, 227, 0.88)' : 'rgba(62, 152, 155, 0.85)',
      swimHover: dark ? '#efea5a' : '#254441',
      strengthLine: dark ? '#efea5a' : '#254441',
      strengthFillTop: dark ? 'rgba(239, 234, 90, 0.28)' : 'rgba(167, 226, 227, 0.45)',
      strengthFillBot: dark ? 'rgba(239, 234, 90, 0.01)' : 'rgba(167, 226, 227, 0.02)',
      pointBorder: dark ? '#254441' : '#ffffff',
      yearPalette: dark
        ? ['#efea5a', '#a7e2e3', '#66b8b9', '#d6d040', '#84d0c7', '#f5f299']
        : ['#254441', '#2c888c', '#b8b118', '#4d8f8a', '#6eb8ba', '#3e6e6a'],
    };
  }

  function destroyChart(key) {
    if (dashState.charts[key]) {
      dashState.charts[key].destroy();
      dashState.charts[key] = null;
    }
  }

  function isRunActivity(activity) {
    return String(activity || '').toLowerCase().includes('run');
  }

  function isSwimActivity(activity) {
    return String(activity || '').toLowerCase().includes('swim');
  }

  function getYearsFromRows(rows, fallbackYears) {
    const set = new Set(fallbackYears || [2027]);
    (rows || []).forEach((r) => {
      const y = Number(String(r.date || '').slice(0, 4));
      if (y >= 2000 && y <= 2100) set.add(y);
    });
    return Array.from(set).sort((a, b) => b - a);
  }

  function getLatestDataYear(rows, fallback) {
    let best = 0;
    (rows || []).forEach((r) => {
      const y = Number(String(r.date || '').slice(0, 4));
      if (y > best && y <= 2100) best = y;
    });
    return best || fallback || 2027;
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

  /* ==========================================================================
     Shared Slider Controls (Dual-Handle Month Range & Single-Year Timeline)
     ========================================================================== */

  function buildMonthTimeline(rows, minYear) {
    let minYM = null;
    let maxYM = null;
    (rows || []).forEach((r) => {
      const ym = String(r.date || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(ym)) return;
      if (!minYM || ym < minYM) minYM = ym;
      if (!maxYM || ym > maxYM) maxYM = ym;
    });
    if (!minYM || !maxYM) return [];
    if (minYear && Number(minYM.slice(0, 4)) > minYear) {
      minYM = `${minYear}-01`;
    }

    const out = [];
    let [y, m] = minYM.split('-').map(Number);
    const [endY, endM] = maxYM.split('-').map(Number);
    while (y < endY || (y === endY && m <= endM)) {
      out.push({
        ym: `${y}-${pad2(m)}`,
        year: y,
        month: m,
        label: `${MONTH_NAMES[m - 1]} '${String(y).slice(2)}`,
      });
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
    return out;
  }

  function resolveRangeWindow(rangeKey, scopeKey, timeline, defaultWindowMonths) {
    const maxIdx = Math.max(0, timeline.length - 1);
    const sig = `${scopeKey}:${timeline.length}:${timeline[0]?.ym || ''}:${timeline[maxIdx]?.ym || ''}`;
    let cur = dashState.ranges[rangeKey];

    if (!cur || cur.sig !== sig) {
      const startIdx = defaultWindowMonths ? Math.max(0, maxIdx - (defaultWindowMonths - 1)) : 0;
      cur = { sig, startIdx, endIdx: maxIdx };
      dashState.ranges[rangeKey] = cur;
    } else {
      cur.endIdx = Math.min(maxIdx, Math.max(0, cur.endIdx));
      cur.startIdx = Math.min(cur.endIdx, Math.max(0, cur.startIdx));
    }

    const startItem = timeline[cur.startIdx] || null;
    const endItem = timeline[cur.endIdx] || null;
    const span = timeline.length ? cur.endIdx - cur.startIdx + 1 : 0;
    const isAllTime = timeline.length <= 1 || (cur.startIdx === 0 && cur.endIdx === maxIdx);
    const label = !timeline.length
      ? 'No Data'
      : isAllTime
      ? `All Time (${startItem.label} — ${endItem.label})`
      : `${startItem.label} — ${endItem.label} (${span} mo)`;

    return {
      startIdx: cur.startIdx,
      endIdx: cur.endIdx,
      maxIdx,
      startYM: startItem ? startItem.ym : '',
      endYM: endItem ? endItem.ym : '',
      startLabel: startItem ? startItem.label : '',
      endLabel: endItem ? endItem.label : '',
      span,
      isAllTime,
      label,
    };
  }

  function filterRowsByYM(rows, startYM, endYM) {
    if (!startYM || !endYM) return rows || [];
    return (rows || []).filter((r) => {
      const ym = String(r.date || '').slice(0, 7);
      return ym >= startYM && ym <= endYM;
    });
  }

  function buildMonthRangeSliderHTML(id, timeline, win) {
    if (!timeline || timeline.length <= 1) return '';
    const maxIdx = win.maxIdx;
    const leftPct = maxIdx > 0 ? (win.startIdx / maxIdx) * 100 : 0;
    const rightPct = maxIdx > 0 ? (win.endIdx / maxIdx) * 100 : 100;
    const distinctYears = Array.from(new Set(timeline.map((t) => t.year))).sort((a, b) => b - a);

    return `
      <div class="range-slider-panel" data-slider-panel="${id}">
        <div class="range-slider-top">
          <span class="range-pill" id="${id}_label">${escapeHtml(win.label)}</span>
          <div class="range-presets">
            <button type="button" class="btn btn-ghost range-preset-btn" data-ms-preset="${id}:6">6M</button>
            <button type="button" class="btn btn-ghost range-preset-btn" data-ms-preset="${id}:12">12M</button>
            ${distinctYears
              .map((y) => `<button type="button" class="btn btn-ghost range-preset-btn" data-ms-preset="${id}:y${y}">${y}</button>`)
              .join('')}
            <button type="button" class="btn btn-ghost range-preset-btn ${win.isAllTime ? 'is-active' : ''}" data-ms-preset="${id}:all">All</button>
          </div>
        </div>
        <div class="dual-range-wrap">
          <div class="dual-range-track"></div>
          <div class="dual-range-fill" id="${id}_fill" style="left:${leftPct}%;width:${Math.max(0, rightPct - leftPct)}%;"></div>
          <input type="range" id="${id}_start" class="dual-range-input" min="0" max="${maxIdx}" step="1" value="${win.startIdx}" aria-label="Start month" />
          <input type="range" id="${id}_end" class="dual-range-input" min="0" max="${maxIdx}" step="1" value="${win.endIdx}" aria-label="End month" />
        </div>
        <div class="range-slider-bounds">
          <span>${escapeHtml(timeline[0].label)}</span>
          <span>${escapeHtml(timeline[maxIdx].label)}</span>
        </div>
      </div>
    `;
  }

  function bindMonthRangeSlider(root, opts) {
    const { id, rangeKey, timeline, onLive, onCommit } = opts;
    if (!root || !timeline || timeline.length <= 1) return;

    const maxIdx = timeline.length - 1;
    const startInput = root.querySelector(`#${id}_start`);
    const endInput = root.querySelector(`#${id}_end`);
    const fillEl = root.querySelector(`#${id}_fill`);
    const labelEl = root.querySelector(`#${id}_label`);
    if (!startInput || !endInput) return;

    const updateVisuals = (changed) => {
      let sIdx = Number(startInput.value);
      let eIdx = Number(endInput.value);
      if (sIdx > eIdx) {
        if (changed === 'start') {
          sIdx = eIdx;
          startInput.value = String(sIdx);
        } else {
          eIdx = sIdx;
          endInput.value = String(eIdx);
        }
      }

      if (dashState.ranges[rangeKey]) {
        dashState.ranges[rangeKey].startIdx = sIdx;
        dashState.ranges[rangeKey].endIdx = eIdx;
      }

      const leftPct = maxIdx > 0 ? (sIdx / maxIdx) * 100 : 0;
      const rightPct = maxIdx > 0 ? (eIdx / maxIdx) * 100 : 100;
      if (fillEl) {
        fillEl.style.left = `${leftPct}%`;
        fillEl.style.width = `${Math.max(0, rightPct - leftPct)}%`;
      }
      if (labelEl) {
        const isAll = sIdx === 0 && eIdx === maxIdx;
        const span = eIdx - sIdx + 1;
        labelEl.textContent = isAll
          ? `All Time (${timeline[sIdx].label} — ${timeline[eIdx].label})`
          : `${timeline[sIdx].label} — ${timeline[eIdx].label} (${span} mo)`;
      }
      if (typeof onLive === 'function') onLive(sIdx, eIdx);
      return { sIdx, eIdx };
    };

    startInput.addEventListener('input', () => updateVisuals('start'));
    endInput.addEventListener('input', () => updateVisuals('end'));
    startInput.addEventListener('change', () => {
      const { sIdx, eIdx } = updateVisuals('start');
      if (typeof onCommit === 'function') onCommit(sIdx, eIdx);
    });
    endInput.addEventListener('change', () => {
      const { sIdx, eIdx } = updateVisuals('end');
      if (typeof onCommit === 'function') onCommit(sIdx, eIdx);
    });

    root.querySelectorAll(`[data-ms-preset^="${id}:"]`).forEach((btn) => {
      btn.addEventListener('click', () => {
        const mode = btn.getAttribute('data-ms-preset').split(':')[1];
        let sIdx = 0;
        let eIdx = maxIdx;
        if (mode === 'all') {
          sIdx = 0;
          eIdx = maxIdx;
        } else if (mode.startsWith('y')) {
          const yr = Number(mode.slice(1));
          const first = timeline.findIndex((t) => t.year === yr);
          let last = -1;
          for (let i = timeline.length - 1; i >= 0; i--) {
            if (timeline[i].year === yr) {
              last = i;
              break;
            }
          }
          if (first !== -1 && last !== -1) {
            sIdx = first;
            eIdx = last;
          }
        } else {
          const count = Number(mode) || 12;
          eIdx = maxIdx;
          sIdx = Math.max(0, maxIdx - (count - 1));
        }

        startInput.value = String(sIdx);
        endInput.value = String(eIdx);
        updateVisuals('end');
        if (typeof onCommit === 'function') onCommit(sIdx, eIdx);
      });
    });
  }

  function buildYearSliderHTML(id, yearsDesc, selectedYear) {
    const yearsAsc = yearsDesc.slice().sort((a, b) => a - b);
    if (yearsAsc.length <= 1) return '';
    const maxIdx = yearsAsc.length - 1;
    const idx = Math.max(0, yearsAsc.indexOf(Number(selectedYear)));
    const pct = maxIdx > 0 ? (idx / maxIdx) * 100 : 100;

    return `
      <div class="range-slider-panel" data-year-slider="${id}">
        <div class="range-slider-top">
          <span class="range-pill" id="${id}_label">Year: ${yearsAsc[idx]}</span>
          <div class="range-presets">
            ${yearsAsc
              .map(
                (y) =>
                  `<button type="button" class="btn btn-ghost range-preset-btn ${y === Number(selectedYear) ? 'is-active' : ''}" data-ys-pick="${id}:${y}">${y}</button>`
              )
              .join('')}
          </div>
        </div>
        <div class="dual-range-wrap">
          <div class="dual-range-track"></div>
          <div class="dual-range-fill" id="${id}_fill" style="left:0%;width:${pct}%;"></div>
          <input type="range" id="${id}_input" class="dual-range-input single-range-input" min="0" max="${maxIdx}" step="1" value="${idx}" aria-label="Select year" />
        </div>
        <div class="range-slider-bounds">
          <span>${yearsAsc[0]}</span>
          <span>${yearsAsc[maxIdx]}</span>
        </div>
      </div>
    `;
  }

  function bindYearSlider(root, id, yearsDesc, onSelect) {
    const yearsAsc = yearsDesc.slice().sort((a, b) => a - b);
    if (!root || yearsAsc.length <= 1) return;
    const maxIdx = yearsAsc.length - 1;
    const input = root.querySelector(`#${id}_input`);
    const fill = root.querySelector(`#${id}_fill`);
    const label = root.querySelector(`#${id}_label`);

    input?.addEventListener('input', () => {
      const idx = Number(input.value);
      const yr = yearsAsc[idx];
      if (fill) fill.style.width = `${maxIdx > 0 ? (idx / maxIdx) * 100 : 100}%`;
      if (label) label.textContent = `Year: ${yr}`;
    });

    input?.addEventListener('change', () => {
      const yr = yearsAsc[Number(input.value)];
      if (yr) onSelect(yr);
    });

    root.querySelectorAll(`[data-ys-pick^="${id}:"]`).forEach((btn) => {
      btn.addEventListener('click', () => {
        const yr = Number(btn.getAttribute('data-ys-pick').split(':')[1]);
        if (yr) onSelect(yr);
      });
    });
  }

  function computeStreaks(allDays, isHitFn, latestLoggedDate, year) {
    let longest = 0;
    let running = 0;
    allDays.forEach((iso) => {
      if (isHitFn(iso)) {
        running += 1;
        if (running > longest) longest = running;
      } else {
        running = 0;
      }
    });

    const todayISO = App.Storage.getTodayISO();
    const todayInYear = todayISO.startsWith(`${year}-`) ? todayISO : null;
    let anchorISO = todayInYear || latestLoggedDate;
    if (todayInYear && latestLoggedDate && latestLoggedDate > todayInYear) {
      anchorISO = latestLoggedDate;
    }

    let current = 0;
    let anchorLabel = 'No streak yet';
    if (anchorISO) {
      let idx = allDays.indexOf(anchorISO);
      if (idx > 0 && !isHitFn(allDays[idx]) && allDays[idx] === todayInYear && isHitFn(allDays[idx - 1])) {
        idx -= 1;
      }
      if (idx >= 0 && isHitFn(allDays[idx])) {
        anchorLabel = `Through ${formatNiceDate(allDays[idx]).replace(/,\s*\d{4}$/, '')}`;
        while (idx >= 0 && isHitFn(allDays[idx])) {
          current += 1;
          idx -= 1;
        }
      }
    }
    return { current, longest, anchorLabel };
  }

  function buildHeatmapGridHTML(year, allDays, getCellMeta, activeDate, gridId) {
    const jan1 = new Date(year, 0, 1);
    const startPad = jan1.getDay();
    const cells = [];
    for (let p = 0; p < startPad; p++) cells.push({ pad: true });
    allDays.forEach((iso) => cells.push({ pad: false, iso, meta: getCellMeta(iso) }));

    const totalWeeks = Math.ceil(cells.length / 7);
    const monthLabels = new Array(totalWeeks).fill('');
    let lastMonthSeen = -1;
    for (let w = 0; w < totalWeeks; w++) {
      for (let d = 0; d < 7; d++) {
        const cell = cells[w * 7 + d];
        if (cell && !cell.pad) {
          const mIdx = Number(cell.iso.slice(5, 7)) - 1;
          if (mIdx !== lastMonthSeen) {
            monthLabels[w] = MONTH_NAMES[mIdx];
            lastMonthSeen = mIdx;
          }
          break;
        }
      }
    }

    return `
      <div class="heatmap-scroll">
        <div class="heatmap-months" style="grid-template-columns: 28px repeat(${totalWeeks}, 13px);">
          <span></span>
          ${monthLabels.map((m) => `<span>${m}</span>`).join('')}
        </div>
        <div class="heatmap-body">
          <div class="heatmap-days" aria-hidden="true">
            <span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span>
          </div>
          <div class="heatmap-grid" id="${gridId}">
            ${cells
              .map((cell) => {
                if (cell.pad) return '<span class="hm-cell is-empty-pad" aria-hidden="true"></span>';
                const sel = cell.iso === activeDate ? ' is-selected' : '';
                return `<button type="button" class="hm-cell${sel}" data-date="${cell.iso}" data-level="${cell.meta.level}" title="${escapeHtml(cell.meta.title)}" aria-label="${escapeHtml(cell.meta.title)}"></button>`;
              })
              .join('')}
          </div>
        </div>
      </div>
    `;
  }

  /* ==========================================================================
     1. HOME TAB: ALL-ACTIVITY 30-MINUTE DAILY MOVEMENT HEATMAP
     ========================================================================== */

  function buildAllActivityLedgers(data, settings, year) {
    const prefix = `${year}-`;
    const gymCredit = Number(settings.gymDurationCredit ?? 45);
    const ledgers = { Me: {}, Her: {} };

    function ensure(person, date) {
      if (!ledgers[person][date]) ledgers[person][date] = { minutes: 0, items: [] };
      return ledgers[person][date];
    }

    (data.cardio || []).forEach((c) => {
      if (!c.date || !c.date.startsWith(prefix)) return;
      const person = c.person === 'Her' ? 'Her' : 'Me';
      const mins = Number(c.durationMin) || 0;
      if (mins <= 0) return;
      const day = ensure(person, c.date);
      day.minutes += mins;
      const distStr = c.distanceMi ? `, ${c.distanceMi} mi` : '';
      day.items.push(`${c.activity || 'Cardio'} (${mins}m${distStr})`);
    });

    (data.supplemental || []).forEach((s) => {
      if (!s.date || !s.date.startsWith(prefix)) return;
      const mins = Number(s.durationMin) || 0;
      if (mins <= 0) return;
      const targets = s.person === 'Both' ? ['Me', 'Her'] : [s.person === 'Her' ? 'Her' : 'Me'];
      targets.forEach((p) => {
        const day = ensure(p, s.date);
        day.minutes += mins;
        day.items.push(`${s.activity || 'Supplemental'} (${mins}m${s.person === 'Both' ? ' • Shared' : ''})`);
      });
    });

    const gymDays = { Me: {}, Her: {} };
    (data.weights || []).forEach((w) => {
      if (!w.date || !w.date.startsWith(prefix)) return;
      const person = w.person === 'Her' ? 'Her' : 'Me';
      if (!gymDays[person][w.date]) gymDays[person][w.date] = [];
      if (w.exercise && !gymDays[person][w.date].includes(w.exercise)) gymDays[person][w.date].push(w.exercise);
    });

    ['Me', 'Her'].forEach((person) => {
      Object.keys(gymDays[person]).forEach((date) => {
        const lifts = gymDays[person][date];
        const day = ensure(person, date);
        if (gymCredit > 0) day.minutes += gymCredit;
        day.items.push(`Gym Weights: ${lifts.slice(0, 3).join(', ')}${lifts.length > 3 ? ' +' + (lifts.length - 3) : ''} (${gymCredit}m credit)`);
      });
    });

    return ledgers;
  }

  function renderHomeDayDetail(rec, filter, settings, goal) {
    if (!rec) return '<div class="field-hint">Tap any square to inspect that day\'s activity.</div>';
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
        <div class="day-detail-top"><strong>${escapeHtml(formatNiceDate(rec.iso))}</strong>${statusBadge}</div>
        <div class="day-detail-cols">
          <div><div class="day-detail-person">${escapeHtml(meLabel)}: <strong>${rec.meMinutes} min</strong> ${rec.meMinutes >= goal ? '✓' : ''}</div><ul class="day-detail-list">${meList}</ul></div>
          <div><div class="day-detail-person">${escapeHtml(herLabel)}: <strong>${rec.herMinutes} min</strong> ${rec.herMinutes >= goal ? '✓' : ''}</div><ul class="day-detail-list">${herList}</ul></div>
        </div>
      `;
    }

    const items = filter === 'Her' ? rec.herItems : rec.meItems;
    const mins = filter === 'Her' ? rec.herMinutes : rec.meMinutes;
    return `
      <div class="day-detail-top"><strong>${escapeHtml(formatNiceDate(rec.iso))} — ${Math.round(mins * 10) / 10} min</strong>${statusBadge}</div>
      ${items.length ? `<ul class="day-detail-list">${items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>` : '<div class="field-hint" style="margin-top:4px;">No workouts logged on this day.</div>'}
    `;
  }

  function renderOverallTab(data, settings) {
    renderHomeMovement(data, settings);
    renderOverallActivityDays(data, settings);
  }

  function renderHomeMovement(data, settings) {
    const root = document.getElementById('overallMovementRoot');
    if (!root) return;

    const allRows = (data.weights || []).concat(data.cardio || [], data.supplemental || []);
    const years = getYearsFromRows(allRows, [2027, 2026]);
    if (!years.includes(dashState.homeYear)) dashState.homeYear = years[0];

    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);
    const goal = Number(settings.dailyGoalMinutes || 30);
    const ledgers = buildAllActivityLedgers(data, settings, dashState.homeYear);
    const allDays = getYearDays(dashState.homeYear);

    const dayRecords = {};
    let daysHit = 0;
    let totalMinutes = 0;
    let latestLoggedDate = null;

    allDays.forEach((iso) => {
      const meDay = ledgers.Me[iso] || { minutes: 0, items: [] };
      const herDay = ledgers.Her[iso] || { minutes: 0, items: [] };
      let minutes = 0;
      let hit = false;
      let level = '0';

      if (dashState.homeFilter === 'Me') {
        minutes = meDay.minutes;
        hit = minutes >= goal;
      } else if (dashState.homeFilter === 'Her') {
        minutes = herDay.minutes;
        hit = minutes >= goal;
      } else {
        hit = meDay.minutes >= goal && herDay.minutes >= goal;
        minutes = hit
          ? Math.min(meDay.minutes, herDay.minutes)
          : Math.max(meDay.minutes, herDay.minutes) > 0
          ? Math.min(goal - 1, Math.round((meDay.minutes + herDay.minutes) / 2))
          : 0;
      }

      if (hit) {
        daysHit += 1;
        level = minutes >= goal + 60 ? '3' : minutes >= goal + 30 ? '2' : '1';
      } else if (minutes > 0) {
        level = 'partial';
      }

      if (dashState.homeFilter === 'Together') {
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

    const streaks = computeStreaks(allDays, (iso) => dayRecords[iso].hit, latestLoggedDate, dashState.homeYear);
    const pct = Math.round((daysHit / allDays.length) * 100);
    const activeDate =
      (dashState.homeSelectedDate && dayRecords[dashState.homeSelectedDate] && dashState.homeSelectedDate) ||
      latestLoggedDate ||
      allDays[0];
    dashState.homeSelectedDate = activeDate;

    const gridHtml = buildHeatmapGridHTML(
      dashState.homeYear,
      allDays,
      (iso) => {
        const r = dayRecords[iso];
        const title =
          dashState.homeFilter === 'Together'
            ? `${iso}: ${meLabel} ${Math.round(r.meMinutes)}m / ${herLabel} ${Math.round(r.herMinutes)}m`
            : `${iso}: ${Math.round(r.minutes)} min`;
        return { level: r.level, title };
      },
      activeDate,
      'homeHeatmapGrid'
    );

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">${goal}-Minute Daily Movement (${dashState.homeYear})</h2>
          <p class="card-subtitle">
            ${dashState.homeFilter === 'Together'
              ? `Days where both ${escapeHtml(meLabel)} &amp; ${escapeHtml(herLabel)} hit ≥ ${goal} min across all activities.`
              : `All activity combined: Cardio + Weights (${settings.gymDurationCredit ?? 45}m credit) + Supplemental.`}
          </p>
        </div>
        <div class="dash-controls-row">
          <div class="segmented is-compact" role="group" aria-label="Movement Person Filter">
            <button type="button" class="segmented-btn ${dashState.homeFilter === 'Her' ? 'is-active' : ''}" data-home-hm-filter="Her">${escapeHtml(herLabel)}</button>
            <button type="button" class="segmented-btn ${dashState.homeFilter === 'Me' ? 'is-active' : ''}" data-home-hm-filter="Me">${escapeHtml(meLabel)}</button>
            <button type="button" class="segmented-btn ${dashState.homeFilter === 'Together' ? 'is-active' : ''}" data-home-hm-filter="Together">Together</button>
          </div>
        </div>
      </div>

      ${buildYearSliderHTML('homeYearSlider', years, dashState.homeYear)}

      <div class="stat-grid">
        <div class="stat-tile">
          <div class="stat-label">${goal}-Min Days Hit</div>
          <div class="stat-value">${daysHit} <span class="stat-denom">/ ${allDays.length}</span></div>
          <div class="progress-track"><div class="progress-fill" style="width:${pct}%"></div></div>
          <div class="stat-sub">${pct}% of ${dashState.homeYear}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Current Streak</div>
          <div class="stat-value">${streaks.current} <span class="stat-denom">days</span></div>
          <div class="stat-sub">${escapeHtml(streaks.anchorLabel)}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Longest Streak</div>
          <div class="stat-value">${streaks.longest} <span class="stat-denom">days</span></div>
          <div class="stat-sub">Best run in ${dashState.homeYear}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Total Active Time</div>
          <div class="stat-value">${Math.round((totalMinutes / 60) * 10) / 10} <span class="stat-denom">hrs</span></div>
          <div class="stat-sub">All movement in ${dashState.homeYear}</div>
        </div>
      </div>

      <div class="heatmap-wrap">
        ${gridHtml}
        <div class="heatmap-legend">
          <span>Tap any square for workout details</span>
          <div class="legend-swatches">
            <span>0m</span><span class="legend-box" style="background:var(--hm-0)"></span>
            <span>&lt;${goal}m</span><span class="legend-box" style="background:var(--hm-partial)"></span>
            <span>${goal}m+</span><span class="legend-box" style="background:var(--hm-1)"></span>
            <span class="legend-box" style="background:var(--hm-2)"></span>
            <span class="legend-box" style="background:var(--hm-3)"></span><span>90m+</span>
          </div>
        </div>
        <div id="homeDayDetail" class="day-detail-box">
          ${renderHomeDayDetail(dayRecords[activeDate], dashState.homeFilter, settings, goal)}
        </div>
      </div>
    `;

    root.querySelectorAll('[data-home-hm-filter]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.homeFilter = btn.getAttribute('data-home-hm-filter');
        renderHomeMovement(data, settings);
      });
    });

    bindYearSlider(root, 'homeYearSlider', years, (yr) => {
      dashState.homeYear = yr;
      dashState.homeSelectedDate = null;
      renderHomeMovement(data, settings);
    });

    root.querySelector('#homeHeatmapGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.hm-cell[data-date]');
      if (!btn) return;
      const iso = btn.getAttribute('data-date');
      dashState.homeSelectedDate = iso;
      root.querySelectorAll('.hm-cell.is-selected').forEach((el) => el.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      const box = root.querySelector('#homeDayDetail');
      if (box) box.innerHTML = renderHomeDayDetail(dayRecords[iso], dashState.homeFilter, settings, goal);
    });
  }

  function renderOverallActivityDays(data, settings) {
    const root = document.getElementById('overallActivityDaysRoot');
    if (!root) return;

    const allRows = (data.weights || []).concat(data.cardio || [], data.supplemental || []);
    const timeline = buildMonthTimeline(allRows);
    const win = resolveRangeWindow('overallDays', dashState.overallCountPerson, timeline, null);

    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);

    const matchesPerson = (personVal, allowBoth) => {
      if (dashState.overallCountPerson === 'All') return true;
      if (allowBoth && personVal === 'Both') return true;
      return personVal === dashState.overallCountPerson;
    };

    const matchesPeriod = (dateStr) => {
      if (!dateStr) return false;
      if (!win.startYM || !win.endYM) return true;
      const ym = String(dateStr).slice(0, 7);
      return ym >= win.startYM && ym <= win.endYM;
    };

    // Track unique calendar dates (YYYY-MM-DD) per activity category so 2+ logs on 1 day count as 1 day
    const buckets = {
      running: { label: 'Running', days: new Set(), entries: 0 },
      swimming: { label: 'Swimming', days: new Set(), entries: 0 },
      lifting: { label: 'Lifting', days: new Set(), entries: 0 },
      otherCardio: { label: 'Other Cardio', days: new Set(), entries: 0 },
      supplemental: { label: 'Supplemental', days: new Set(), entries: 0 },
    };

    (data.cardio || []).forEach((c) => {
      if (!matchesPeriod(c.date) || !matchesPerson(c.person, false)) return;
      if (isRunActivity(c.activity)) {
        buckets.running.days.add(c.date);
        buckets.running.entries += 1;
      } else if (isSwimActivity(c.activity)) {
        buckets.swimming.days.add(c.date);
        buckets.swimming.entries += 1;
      } else {
        buckets.otherCardio.days.add(c.date);
        buckets.otherCardio.entries += 1;
      }
    });

    (data.weights || []).forEach((w) => {
      if (!matchesPeriod(w.date) || !matchesPerson(w.person, false)) return;
      buckets.lifting.days.add(w.date);
      buckets.lifting.entries += 1;
    });

    (data.supplemental || []).forEach((s) => {
      if (!matchesPeriod(s.date) || !matchesPerson(s.person, true)) return;
      buckets.supplemental.days.add(s.date);
      buckets.supplemental.entries += 1;
    });

    const categories = [buckets.running, buckets.swimming, buckets.lifting];
    if (buckets.otherCardio.days.size > 0) categories.push(buckets.otherCardio);
    if (buckets.supplemental.days.size > 0) categories.push(buckets.supplemental);

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">Days Logged by Activity</h2>
          <p class="card-subtitle">Unique calendar days per activity — multiple workouts on the same day count as 1 day.</p>
        </div>
        <div class="segmented is-compact" role="group" aria-label="Activity Days Person Filter">
          <button type="button" class="segmented-btn ${dashState.overallCountPerson === 'Me' ? 'is-active' : ''}" data-ov-person="Me">${escapeHtml(meLabel)}</button>
          <button type="button" class="segmented-btn ${dashState.overallCountPerson === 'Her' ? 'is-active' : ''}" data-ov-person="Her">${escapeHtml(herLabel)}</button>
          <button type="button" class="segmented-btn ${dashState.overallCountPerson === 'All' ? 'is-active' : ''}" data-ov-person="All">All</button>
        </div>
      </div>

      ${buildMonthRangeSliderHTML('overallDaysSlider', timeline, win)}

      <div class="stat-grid">
        <div class="stat-tile">
          <div class="stat-label">Running Days</div>
          <div class="stat-value" style="color:var(--accent-strong);">${buckets.running.days.size.toLocaleString()}</div>
          <div class="stat-sub">${buckets.running.entries.toLocaleString()} total runs</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Swimming Days</div>
          <div class="stat-value" style="color:var(--cardio-strong);">${buckets.swimming.days.size.toLocaleString()}</div>
          <div class="stat-sub">${buckets.swimming.entries.toLocaleString()} total swims</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Lifting Days</div>
          <div class="stat-value" style="color:var(--strength-strong);">${buckets.lifting.days.size.toLocaleString()}</div>
          <div class="stat-sub">${buckets.lifting.entries.toLocaleString()} sets logged</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Supplemental Days</div>
          <div class="stat-value">${buckets.supplemental.days.size.toLocaleString()}</div>
          <div class="stat-sub">${buckets.supplemental.entries.toLocaleString()} sessions</div>
        </div>
      </div>

      <div class="chart-wrap-tall" style="margin-top:16px;">
        <canvas id="overallActivityDaysChart" aria-label="Days Logged by Activity Bar Chart"></canvas>
      </div>
    `;

    root.querySelectorAll('[data-ov-person]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.overallCountPerson = btn.getAttribute('data-ov-person');
        renderOverallActivityDays(data, settings);
      });
    });

    bindMonthRangeSlider(root, {
      id: 'overallDaysSlider',
      rangeKey: 'overallDays',
      timeline,
      onCommit: () => renderOverallActivityDays(data, settings),
    });

    destroyChart('overallActivityDays');
    const canvas = document.getElementById('overallActivityDaysChart');
    if (canvas && typeof global.Chart !== 'undefined') {
      const colors = getChartColors();
      const barColors = categories.map((_, idx) => colors.yearPalette[idx % colors.yearPalette.length]);

      dashState.charts.overallActivityDays = new global.Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: categories.map((c) => c.label),
          datasets: [
            {
              label: 'Unique Days Logged',
              data: categories.map((c) => c.days.size),
              backgroundColor: barColors,
              borderRadius: 8,
              maxBarThickness: 56,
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
                  const cat = categories[ctx.dataIndex];
                  return `${cat.days.size} unique day${cat.days.size === 1 ? '' : 's'} (${cat.entries} logged entries)`;
                },
              },
            },
          },
          scales: {
            x: {
              grid: { display: false },
              ticks: { color: colors.text, font: { size: 12, weight: '700' } },
            },
            y: {
              beginAtZero: true,
              grid: { color: colors.grid },
              ticks: {
                color: colors.text,
                precision: 0,
                callback: (v) => `${v} days`,
              },
            },
          },
        },
      });
    }
  }

  /* ==========================================================================
     2. RUNNING TAB (StravaStats-Inspired Analytics + Run Heatmap + Cardio Tracker)
     ========================================================================== */

  function getRunningRows(data, person, period) {
    return (data.cardio || []).filter((c) => {
      if (!isRunActivity(c.activity)) return false;
      if (person !== 'All' && c.person !== person) return false;
      if (period && period !== 'ALL' && !String(c.date || '').startsWith(`${period}-`)) return false;
      return true;
    });
  }

  function renderRunningTab(data, settings) {
    const allRunsForPerson = getRunningRows(data, dashState.runPerson, 'ALL');
    const allRunsAny = getRunningRows(data, 'All', 'ALL');
    const runYears = getYearsFromRows(allRunsAny, [2027, 2026, 2023]);
    const runTimeline = buildMonthTimeline(allRunsForPerson, 2023);
    const runWin = resolveRangeWindow('runPeriod', dashState.runPerson, runTimeline, null);

    const filteredRuns = filterRowsByYM(allRunsForPerson, runWin.startYM, runWin.endYM);

    if (!dashState.runHeatmapYear || !runYears.includes(Number(dashState.runHeatmapYear))) {
      dashState.runHeatmapYear = getLatestDataYear(allRunsForPerson.length ? allRunsForPerson : allRunsAny, 2027);
    }
    if (!dashState.runProgressYear || !runYears.includes(Number(dashState.runProgressYear))) {
      dashState.runProgressYear = getLatestDataYear(allRunsForPerson.length ? allRunsForPerson : allRunsAny, 2027);
    }

    renderRunningHeatmap(allRunsForPerson, runYears);
    renderRunningFilterBar(filteredRuns, runTimeline, runWin, data, settings);
    renderRunningProgressGraphics(allRunsForPerson, runYears, data, settings);
    renderRunningMonthlyFreq(allRunsForPerson);
    renderRunningScatterplot(allRunsForPerson);
    renderRunningElevation(filteredRuns, data, settings);
  }

  function renderRunningFilterBar(runs, runTimeline, runWin, data, settings) {
    const root = document.getElementById('runningFilterBarRoot');
    if (!root) return;

    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);
    const totalMiles = Math.round(runs.reduce((s, r) => s + (Number(r.distanceMi) || 0), 0) * 10) / 10;
    const totalMins = runs.reduce((s, r) => s + (Number(r.durationMin) || 0), 0);
    const totalHours = Math.round((totalMins / 60) * 10) / 10;
    const daysOfRunning = Math.round((totalMins / 1440) * 100) / 100;
    const usCrossingPct = Math.round((totalMiles / 2802) * 1000) / 10;
    const totalElev = Math.round(runs.reduce((s, r) => s + (Number(r.elevationFt) || 0), 0));
    const avgPace = totalMiles > 0 ? formatPaceMinSec(totalMins / totalMiles) : '—';

    root.innerHTML = `
      <div class="card-header" style="margin-bottom:10px;">
        <div>
          <h2 class="card-title">Lifetime Running Analytics</h2>
          <p class="card-subtitle">Lifetime totals, US crossing progress, running time, pace, and climbing.</p>
        </div>
        <div class="segmented is-compact" role="group" aria-label="Running Person Filter">
          <button type="button" class="segmented-btn ${dashState.runPerson === 'Me' ? 'is-active' : ''}" data-run-person="Me">${escapeHtml(meLabel)}</button>
          <button type="button" class="segmented-btn ${dashState.runPerson === 'Her' ? 'is-active' : ''}" data-run-person="Her">${escapeHtml(herLabel)}</button>
          <button type="button" class="segmented-btn ${dashState.runPerson === 'All' ? 'is-active' : ''}" data-run-person="All">All</button>
        </div>
      </div>

      ${buildMonthRangeSliderHTML('runPeriodSlider', runTimeline, runWin)}

      <div class="stat-grid-5">
        <div class="stat-tile">
          <div class="stat-label">Runs</div>
          <div class="stat-value" style="color:var(--race-strong);">${runs.length.toLocaleString()}</div>
          <div class="stat-sub">${escapeHtml(runWin.isAllTime ? 'All time' : `${runWin.startLabel} – ${runWin.endLabel}`)}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Total Distance</div>
          <div class="stat-value">${totalMiles.toLocaleString()} <span class="stat-denom">mi</span></div>
          <div class="stat-sub">${usCrossingPct}% across the US</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Total Time</div>
          <div class="stat-value">${totalHours.toLocaleString()} <span class="stat-denom">hrs</span></div>
          <div class="stat-sub">${daysOfRunning} days of running</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Overall Avg Pace</div>
          <div class="stat-value">${escapeHtml(avgPace)}</div>
          <div class="stat-sub">Weighted by mileage</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Total Climbing</div>
          <div class="stat-value">${totalElev.toLocaleString()} <span class="stat-denom">ft</span></div>
          <div class="stat-sub">${totalMiles > 0 ? Math.round(totalElev / totalMiles) + ' ft/mi avg' : '—'}</div>
        </div>
      </div>
    `;

    root.querySelectorAll('[data-run-person]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.runPerson = btn.getAttribute('data-run-person');
        renderRunningTab(data, settings);
      });
    });

    bindMonthRangeSlider(root, {
      id: 'runPeriodSlider',
      rangeKey: 'runPeriod',
      timeline: runTimeline,
      onCommit: () => renderRunningTab(data, settings),
    });
  }

  function renderRunningHeatmap(allRunsForPerson, runYears) {
    const root = document.getElementById('runningHeatmapRoot');
    if (!root) return;

    const year = Number(dashState.runHeatmapYear) || getLatestDataYear(allRunsForPerson, 2027);

    const prefix = `${year}-`;
    const allDays = getYearDays(year);
    const byDay = {};
    let totalMiles = 0;
    let totalMins = 0;
    let runs5Plus = 0;
    let runs10Plus = 0;
    let latestDate = null;

    allRunsForPerson.forEach((r) => {
      if (!r.date || !r.date.startsWith(prefix)) return;
      if (!byDay[r.date]) byDay[r.date] = { miles: 0, mins: 0, elev: 0, runs: [] };
      const mi = Number(r.distanceMi) || 0;
      const min = Number(r.durationMin) || 0;
      const elev = Number(r.elevationFt) || 0;
      byDay[r.date].miles += mi;
      byDay[r.date].mins += min;
      byDay[r.date].elev += elev;
      byDay[r.date].runs.push({
        distanceMi: mi,
        durationMin: min,
        pace: r.pace || (mi > 0 && min > 0 ? formatPaceMinSec(min / mi) : '—'),
        elevationFt: elev,
      });
      totalMiles += mi;
      totalMins += min;
      if (mi >= 5) runs5Plus += 1;
      if (mi >= 10) runs10Plus += 1;
      if (!latestDate || r.date > latestDate) latestDate = r.date;
    });

    const runDays = Object.keys(byDay).length;
    const activeDate =
      (dashState.runHeatmapSelectedDate && dashState.runHeatmapSelectedDate.startsWith(prefix) && dashState.runHeatmapSelectedDate) ||
      latestDate ||
      allDays[0];
    dashState.runHeatmapSelectedDate = activeDate;

    const renderRunDayBox = (iso) => {
      const d = byDay[iso];
      if (!d) return `<div class="day-detail-top"><strong>${escapeHtml(formatNiceDate(iso))}</strong><span class="badge">No Run</span></div>`;
      return `
        <div class="day-detail-top">
          <strong>${escapeHtml(formatNiceDate(iso))}</strong>
          <span class="badge badge-race">🏃 Run Day</span>
        </div>
        <div class="run-detail-table-wrap">
          <table class="run-detail-table">
            <thead>
              <tr>
                <th>Distance</th>
                <th>Total Time</th>
                <th>Pace</th>
                <th>Elevation</th>
              </tr>
            </thead>
            <tbody>
              ${d.runs
                .map(
                  (run) => `
                <tr>
                  <td><strong>${run.distanceMi} mi</strong></td>
                  <td>${run.durationMin} min</td>
                  <td>${escapeHtml(run.pace)}</td>
                  <td>${run.elevationFt > 0 ? '+' + run.elevationFt.toLocaleString() + ' ft' : '—'}</td>
                </tr>
              `
                )
                .join('')}
            </tbody>
          </table>
        </div>
      `;
    };

    const gridHtml = buildHeatmapGridHTML(
      year,
      allDays,
      (iso) => {
        const d = byDay[iso];
        if (!d) return { level: '0', title: `${iso}: Rest` };
        const lvl = d.miles >= 7 ? '3' : d.miles >= 3 ? '2' : '1';
        return { level: lvl, title: `${iso}: ${Math.round(d.miles * 100) / 100} mi (${Math.round(d.mins)} min)` };
      },
      activeDate,
      'runHeatmapGrid'
    );

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">Running Consistency Heatmap</h2>
          <p class="card-subtitle">${year} daily running calendar shaded by mileage.</p>
        </div>
        <select id="runHeatmapYearSelect" class="select year-select" aria-label="Running Heatmap Year">
          ${runYears.map((y) => `<option value="${y}" ${year === y ? 'selected' : ''}>${y}</option>`).join('')}
        </select>
      </div>

      <div class="stat-grid">
        <div class="stat-tile">
          <div class="stat-label">Run Days (${year})</div>
          <div class="stat-value" style="color:var(--race-strong);">${runDays}</div>
          <div class="stat-sub">${Math.round((runDays / allDays.length) * 100)}% of days</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Miles</div>
          <div class="stat-value">${Math.round(totalMiles * 10) / 10} <span class="stat-denom">mi</span></div>
          <div class="stat-sub">in ${year} • ${Math.round((totalMins / 60) * 10) / 10} hrs</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">5+ Mile Runs</div>
          <div class="stat-value">${runs5Plus}</div>
          <div class="stat-sub">Logged in ${year}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">10+ Mile Runs</div>
          <div class="stat-value">${runs10Plus}</div>
          <div class="stat-sub">Long runs in ${year}</div>
        </div>
      </div>

      <div class="heatmap-wrap hm-theme-run">
        ${gridHtml}
        <div class="heatmap-legend">
          <span>Tap any square for run details</span>
          <div class="legend-swatches">
            <span>0</span><span class="legend-box" style="background:var(--hm-0)"></span>
            <span>&lt;3 mi</span><span class="legend-box" style="background:var(--hm-1)"></span>
            <span>3–7 mi</span><span class="legend-box" style="background:var(--hm-2)"></span>
            <span>7+ mi</span><span class="legend-box" style="background:var(--hm-3)"></span>
          </div>
        </div>
        <div id="runHeatmapDayDetail" class="day-detail-box">${renderRunDayBox(activeDate)}</div>
      </div>
    `;

    root.querySelector('#runHeatmapYearSelect')?.addEventListener('change', (e) => {
      dashState.runHeatmapYear = Number(e.target.value) || year;
      dashState.runHeatmapSelectedDate = null;
      renderRunningHeatmap(allRunsForPerson, runYears);
    });

    root.querySelector('#runHeatmapGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.hm-cell[data-date]');
      if (!btn) return;
      const iso = btn.getAttribute('data-date');
      dashState.runHeatmapSelectedDate = iso;
      root.querySelectorAll('.hm-cell.is-selected').forEach((el) => el.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      const box = root.querySelector('#runHeatmapDayDetail');
      if (box) box.innerHTML = renderRunDayBox(iso);
    });
  }

  function renderRunningProgressGraphics(allRunsForPerson, runYears, data, settings) {
    const root = document.getElementById('runningProgressRoot');
    if (!root) return;

    const goalMiles = Number(settings.annualRunGoalMiles || 500);
    const activeGoalYear = Number(dashState.runProgressYear) || getLatestDataYear(allRunsForPerson, 2027);
    const goalYearRuns = allRunsForPerson.filter((r) => String(r.date || '').startsWith(`${activeGoalYear}-`));
    const goalYearMiles = Math.round(goalYearRuns.reduce((s, r) => s + (Number(r.distanceMi) || 0), 0) * 10) / 10;
    const goalPctRaw = Math.round((goalYearMiles / Math.max(1, goalMiles)) * 100);
    const goalPct = Math.min(100, Math.max(0, goalPctRaw));

    // Semi-circular progress dial geometry (r = 86, center = 110,112)
    const dialArcLen = Math.PI * 86;
    const dialDashOffset = (dialArcLen * (1 - goalPct / 100)).toFixed(2);
    const dialAngle = Math.PI * (1 - goalPct / 100);
    const dialDotX = (110 + 86 * Math.cos(dialAngle)).toFixed(2);
    const dialDotY = (112 - 86 * Math.sin(dialAngle)).toFixed(2);

    // Distance Distribution Buckets (for selected year in dropdown)
    const buckets = [
      { label: '< 3 mi', count: 0 },
      { label: '3 – 6 mi', count: 0 },
      { label: '6 – 10 mi', count: 0 },
      { label: '10+ mi', count: 0 },
    ];
    let longestRun = null;
    let fastestRun = null;

    goalYearRuns.forEach((r) => {
      const mi = Number(r.distanceMi) || 0;
      const min = Number(r.durationMin) || 0;
      if (mi < 3) buckets[0].count += 1;
      else if (mi < 6) buckets[1].count += 1;
      else if (mi < 10) buckets[2].count += 1;
      else buckets[3].count += 1;

      if (mi > 0 && (!longestRun || mi > longestRun.distanceMi)) longestRun = r;
      if (mi >= 2 && min > 0) {
        const paceVal = min / mi;
        if (paceVal >= 4 && paceVal <= 20 && (!fastestRun || paceVal < fastestRun.paceVal)) {
          fastestRun = Object.assign({ paceVal }, r);
        }
      }
    });
    const maxBucket = Math.max(1, ...buckets.map((b) => b.count));

    const yearsWithRuns = runYears.filter((y) =>
      allRunsForPerson.some((r) => String(r.date || '').startsWith(`${y}-`))
    ).slice(0, 5);

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">Running Progress Graphics</h2>
          <p class="card-subtitle">Annual mileage goal, cumulative year-over-year comparison, and distance distribution.</p>
        </div>
        <div class="dash-controls-row">
          <select id="runProgressYearSelect" class="select year-select" aria-label="Running Progress Year">
            ${runYears
              .map((y) => `<option value="${y}" ${activeGoalYear === y ? 'selected' : ''}>${y}</option>`)
              .join('')}
          </select>
          <button type="button" id="editRunGoalBtn" class="btn btn-ghost">Edit Goal</button>
        </div>
      </div>

      <div class="progress-graphics-grid">
        <div class="progress-card">
          <div class="progress-card-top">
            <span class="progress-card-title">${activeGoalYear} Annual Mileage Goal</span>
            <span class="badge badge-race">${goalPctRaw}%</span>
          </div>
          <div class="goal-dial-wrap">
            <svg class="goal-dial-svg" viewBox="0 0 220 132" role="img" aria-label="${activeGoalYear} Annual Mileage Goal: ${goalPctRaw}% (${goalYearMiles} of ${goalMiles} miles)">
              <defs>
                <linearGradient id="runGoalDialGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stop-color="var(--frosted)" />
                  <stop offset="100%" stop-color="var(--banana)" />
                </linearGradient>
              </defs>
              <path
                d="M 24 112 A 86 86 0 0 1 196 112"
                fill="none"
                stroke="var(--bg-subtle)"
                stroke-width="16"
                stroke-linecap="round"
              />
              <path
                d="M 24 112 A 86 86 0 0 1 196 112"
                fill="none"
                stroke="url(#runGoalDialGrad)"
                stroke-width="16"
                stroke-linecap="round"
                stroke-dasharray="${dialArcLen.toFixed(2)}"
                stroke-dashoffset="${dialDashOffset}"
                class="goal-dial-arc"
              />
              <circle
                cx="${dialDotX}"
                cy="${dialDotY}"
                r="7"
                fill="var(--bg-elevated)"
                stroke="var(--accent)"
                stroke-width="3.5"
              />
              <text x="110" y="86" text-anchor="middle" class="goal-dial-pct">${goalPctRaw}%</text>
              <text x="110" y="108" text-anchor="middle" class="goal-dial-miles">${goalYearMiles.toLocaleString()} / ${goalMiles.toLocaleString()} mi</text>
              <text x="24" y="128" text-anchor="middle" class="goal-dial-bound">0</text>
              <text x="196" y="128" text-anchor="middle" class="goal-dial-bound">${goalMiles.toLocaleString()} mi</text>
            </svg>
          </div>
          <div class="stat-sub" style="text-align:center;margin-top:2px;">
            ${goalYearMiles >= goalMiles
              ? `🎉 Goal crushed by ${Math.round((goalYearMiles - goalMiles) * 10) / 10} mi!`
              : `${Math.round((goalMiles - goalYearMiles) * 10) / 10} mi remaining across ${goalYearRuns.length} runs logged in ${activeGoalYear}`}
          </div>
          <div class="form-row-2" style="margin-top:12px;">
            <div class="stat-tile" style="padding:10px;">
              <div class="stat-label">Longest Run (${activeGoalYear})</div>
              <div style="font-weight:800;font-size:1.05rem;">${longestRun ? longestRun.distanceMi + ' mi' : '—'}</div>
              <div class="stat-sub">${longestRun ? longestRun.date : 'No runs'}</div>
            </div>
            <div class="stat-tile" style="padding:10px;">
              <div class="stat-label">Fastest Pace (2+ mi)</div>
              <div style="font-weight:800;font-size:1.05rem;">${fastestRun ? formatPaceMinSec(fastestRun.paceVal) : '—'}</div>
              <div class="stat-sub">${fastestRun ? `${fastestRun.distanceMi} mi on ${fastestRun.date}` : 'No runs'}</div>
            </div>
          </div>
        </div>

        <div class="progress-card">
          <div class="progress-card-top">
            <span class="progress-card-title">${activeGoalYear} Distance Distribution</span>
            <span class="field-hint">${goalYearRuns.length} runs</span>
          </div>
          <div class="bucket-list">
            ${buckets
              .map((b) => {
                const barPct = Math.round((b.count / maxBucket) * 100);
                const share = goalYearRuns.length ? Math.round((b.count / goalYearRuns.length) * 100) : 0;
                return `
                  <div class="bucket-row">
                    <span class="bucket-label">${b.label}</span>
                    <div class="bucket-track"><div class="bucket-fill" style="width:${barPct}%"></div></div>
                    <span class="bucket-count">${b.count} (${share}%)</span>
                  </div>
                `;
              })
              .join('')}
          </div>
        </div>
      </div>

      ${
        yearsWithRuns.length > 0
          ? `<div style="margin-top:16px;">
               <div class="recent-header">Cumulative Mileage Progress (Year-over-Year)</div>
               <div class="chart-wrap">
                 <canvas id="runningCumulativeChart" aria-label="Cumulative Mileage Year-over-Year Chart"></canvas>
               </div>
             </div>`
          : ''
      }
    `;

    root.querySelector('#runProgressYearSelect')?.addEventListener('change', (e) => {
      dashState.runProgressYear = Number(e.target.value) || activeGoalYear;
      renderRunningProgressGraphics(allRunsForPerson, runYears, data, settings);
    });

    root.querySelector('#editRunGoalBtn')?.addEventListener('click', () => App.UI.openSettings());

    destroyChart('runCumulative');
    const canvas = document.getElementById('runningCumulativeChart');
    if (canvas && yearsWithRuns.length > 0 && typeof global.Chart !== 'undefined') {
      const colors = getChartColors();
      const datasets = yearsWithRuns.map((y, idx) => {
        const monthly = new Array(12).fill(0);
        let maxMonth = -1;
        allRunsForPerson.forEach((r) => {
          if (!String(r.date || '').startsWith(`${y}-`)) return;
          const m = Number(r.date.slice(5, 7)) - 1;
          if (m >= 0 && m < 12) {
            monthly[m] += Number(r.distanceMi) || 0;
            if (m > maxMonth) maxMonth = m;
          }
        });
        let runningSum = 0;
        const cum = monthly.map((val, mIdx) => {
          if (mIdx > maxMonth) return null;
          runningSum += val;
          return Math.round(runningSum * 10) / 10;
        });
        const color = colors.yearPalette[idx % colors.yearPalette.length];
        return {
          label: String(y),
          data: cum,
          borderColor: color,
          backgroundColor: color,
          tension: 0.25,
          borderWidth: idx === 0 ? 3 : 2,
          pointRadius: 3,
          spanGaps: false,
        };
      });

      dashState.charts.runCumulative = new global.Chart(canvas.getContext('2d'), {
        type: 'line',
        data: { labels: MONTH_NAMES, datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: colors.text, boxWidth: 12 } },
            tooltip: {
              backgroundColor: colors.tooltipBg,
              callbacks: {
                label: (ctx) => `${ctx.dataset.label}: ${ctx.parsed.y} mi cumulative`,
              },
            },
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: colors.text } },
            y: {
              beginAtZero: true,
              grid: { color: colors.grid },
              ticks: { color: colors.text, callback: (v) => `${v} mi` },
            },
          },
        },
      });
    }
  }

  function buildContinuousRunMonths(runs, minYear) {
    const map = {};
    let minYM = null;
    let maxYM = null;

    (runs || []).forEach((r) => {
      const ym = String(r.date || '').slice(0, 7);
      if (!/^\d{4}-\d{2}$/.test(ym)) return;
      if (!map[ym]) map[ym] = { mi: 0, count: 0 };
      map[ym].mi += Number(r.distanceMi) || 0;
      map[ym].count += 1;
      if (!minYM || ym < minYM) minYM = ym;
      if (!maxYM || ym > maxYM) maxYM = ym;
    });

    if (!minYM || !maxYM) return [];
    if (minYear && Number(minYM.slice(0, 4)) > minYear) {
      minYM = `${minYear}-01`;
    }

    const out = [];
    let [y, m] = minYM.split('-').map(Number);
    const [endY, endM] = maxYM.split('-').map(Number);
    while (y < endY || (y === endY && m <= endM)) {
      const ym = `${y}-${pad2(m)}`;
      const rec = map[ym] || { mi: 0, count: 0 };
      out.push({
        ym,
        year: y,
        month: m,
        label: `${MONTH_NAMES[m - 1]} '${String(y).slice(2)}`,
        miles: Math.round(rec.mi * 10) / 10,
        count: rec.count,
      });
      m += 1;
      if (m > 12) {
        m = 1;
        y += 1;
      }
    }
    return out;
  }

  function renderRunningMonthlyFreq(allRunsForPerson) {
    const root = document.getElementById('runningMonthlyFreqRoot');
    if (!root) return;

    const timeline = buildContinuousRunMonths(allRunsForPerson, 2023);
    const win = resolveRangeWindow('runMonthly', dashState.runPerson, timeline, null);

    const computeSeries = (sIdx, eIdx) => {
      const slice = timeline.slice(sIdx, eIdx + 1);
      const startLbl = slice[0]?.label || '';
      const endLbl = slice[slice.length - 1]?.label || '';
      return {
        labels: slice.map((x) => x.label),
        miles: slice.map((x) => x.miles),
        freq: slice.map((x) => x.count),
        subtitle:
          slice.length > 0
            ? `${startLbl} — ${endLbl} (${slice.length} mo) • total distance (bars) vs. run count (line).`
            : 'Monthly distance (bars) vs. run frequency (line).',
      };
    };

    const initial = computeSeries(win.startIdx, win.endIdx);

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">Monthly Distance &amp; Frequency</h2>
          <p class="card-subtitle" id="runMonthlyFreqSubtitle">${escapeHtml(initial.subtitle)}</p>
        </div>
      </div>

      ${buildMonthRangeSliderHTML('runMonthlySlider', timeline, win)}

      ${
        allRunsForPerson.length === 0
          ? '<p class="field-hint">No runs logged for this filter yet.</p>'
          : '<div class="chart-wrap-tall"><canvas id="runningMonthlyFreqChart" aria-label="Monthly Distance and Frequency Chart"></canvas></div>'
      }
    `;

    destroyChart('runMonthlyFreq');
    const canvas = document.getElementById('runningMonthlyFreqChart');
    if (canvas && allRunsForPerson.length > 0 && typeof global.Chart !== 'undefined') {
      const colors = getChartColors();
      dashState.charts.runMonthlyFreq = new global.Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: initial.labels,
          datasets: [
            {
              type: 'bar',
              label: 'Distance (mi)',
              data: initial.miles,
              yAxisID: 'y',
              backgroundColor: colors.primaryBar,
              hoverBackgroundColor: colors.primaryHover,
              borderRadius: 6,
              maxBarThickness: 34,
            },
            {
              type: 'line',
              label: 'Runs (#)',
              data: initial.freq,
              yAxisID: 'y1',
              borderColor: colors.secondaryLine,
              backgroundColor: colors.secondaryLine,
              borderWidth: 2.5,
              tension: 0.3,
              pointRadius: 4,
              pointHoverRadius: 6,
            },
          ],
        },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          interaction: { mode: 'index', intersect: false },
          plugins: {
            legend: { labels: { color: colors.text, boxWidth: 12 } },
            tooltip: { backgroundColor: colors.tooltipBg },
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: colors.text, font: { size: 11 } } },
            y: {
              position: 'left',
              beginAtZero: true,
              grid: { color: colors.grid },
              ticks: { color: colors.text, callback: (v) => `${v} mi` },
            },
            y1: {
              position: 'right',
              beginAtZero: true,
              grid: { drawOnChartArea: false },
              ticks: { color: colors.secondaryLine, precision: 0, callback: (v) => `${v} runs` },
            },
          },
        },
      });
    }

    const subEl = root.querySelector('#runMonthlyFreqSubtitle');
    const applyLive = (sIdx, eIdx) => {
      const next = computeSeries(sIdx, eIdx);
      if (subEl) subEl.textContent = next.subtitle;
      const chart = dashState.charts.runMonthlyFreq;
      if (chart) {
        chart.data.labels = next.labels;
        chart.data.datasets[0].data = next.miles;
        chart.data.datasets[1].data = next.freq;
        chart.update('none');
      }
    };

    bindMonthRangeSlider(root, {
      id: 'runMonthlySlider',
      rangeKey: 'runMonthly',
      timeline,
      onLive: applyLive,
      onCommit: applyLive,
    });
  }

  function matchesScatterDistance(dist, filter) {
    if (filter === '<5') return dist < 5;
    if (filter === '5-8') return dist >= 5 && dist < 8;
    if (filter === '8-12') return dist >= 8 && dist < 12;
    if (filter === '12-16') return dist >= 12 && dist < 16;
    if (filter === '16+') return dist >= 16;
    return true;
  }

  function renderRunningScatterplot(allRunsForPerson) {
    const root = document.getElementById('runningScatterRoot');
    if (!root) return;

    const timeline = buildMonthTimeline(allRunsForPerson, 2023);
    const win = resolveRangeWindow('runScatter', dashState.runPerson, timeline, null);
    const dateFiltered = filterRowsByYM(allRunsForPerson, win.startYM, win.endYM);

    const byYear = {};
    dateFiltered.forEach((r) => {
      const dist = Number(r.distanceMi) || 0;
      const dur = Number(r.durationMin) || 0;
      if (dist <= 0.2 || dur <= 0) return;
      if (!matchesScatterDistance(dist, dashState.runScatterDist)) return;
      const paceVal = dur / dist;
      if (!isFinite(paceVal) || paceVal < 4 || paceVal > 20) return;
      const yr = String(r.date || '').slice(0, 4) || 'Other';
      if (!byYear[yr]) byYear[yr] = [];
      byYear[yr].push({
        x: Math.round(dist * 100) / 100,
        y: Math.round(paceVal * 100) / 100,
        raw: r,
      });
    });

    const years = Object.keys(byYear).sort((a, b) => b.localeCompare(a));
    const totalPoints = years.reduce((sum, y) => sum + byYear[y].length, 0);
    const distOptions = [
      { id: 'ALL', label: 'All' },
      { id: '<5', label: '<5 mi' },
      { id: '5-8', label: '5–8 mi' },
      { id: '8-12', label: '8–12 mi' },
      { id: '12-16', label: '12–16 mi' },
      { id: '16+', label: '16+ mi' },
    ];

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">Pace vs. Distance Scatterplot</h2>
          <p class="card-subtitle">Faster paces sit higher on the vertical axis; filter by distance bucket or date range.</p>
        </div>
        <span class="badge badge-race">${totalPoints} runs plotted</span>
      </div>

      <div class="scatter-filter-row">
        <div class="scatter-pills" role="group" aria-label="Distance Filter">
          ${distOptions
            .map(
              (opt) =>
                `<button type="button" class="scatter-pill-btn ${dashState.runScatterDist === opt.id ? 'is-active' : ''}" data-scatter-dist="${opt.id}">${opt.label}</button>`
            )
            .join('')}
        </div>
      </div>

      ${buildMonthRangeSliderHTML('runScatterSlider', timeline, win)}

      ${
        totalPoints === 0
          ? '<p class="field-hint">No runs match this distance bucket and date range.</p>'
          : '<div class="chart-wrap-tall"><canvas id="runningScatterChart" aria-label="Pace vs Distance Scatterplot"></canvas></div>'
      }
    `;

    root.querySelectorAll('[data-scatter-dist]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.runScatterDist = btn.getAttribute('data-scatter-dist');
        renderRunningScatterplot(allRunsForPerson);
      });
    });

    bindMonthRangeSlider(root, {
      id: 'runScatterSlider',
      rangeKey: 'runScatter',
      timeline,
      onCommit: () => renderRunningScatterplot(allRunsForPerson),
    });

    destroyChart('runScatter');
    const canvas = document.getElementById('runningScatterChart');
    if (canvas && totalPoints > 0 && typeof global.Chart !== 'undefined') {
      const colors = getChartColors();
      const datasets = years.map((yr, idx) => {
        const col = colors.yearPalette[idx % colors.yearPalette.length];
        return {
          label: yr,
          data: byYear[yr],
          backgroundColor: col + 'cc',
          borderColor: col,
          borderWidth: 1,
          pointRadius: 5,
          pointHoverRadius: 7,
        };
      });

      dashState.charts.runScatter = new global.Chart(canvas.getContext('2d'), {
        type: 'scatter',
        data: { datasets },
        options: {
          responsive: true,
          maintainAspectRatio: false,
          plugins: {
            legend: { labels: { color: colors.text, boxWidth: 10 } },
            tooltip: {
              backgroundColor: colors.tooltipBg,
              callbacks: {
                label: (ctx) => {
                  const pt = ctx.raw;
                  const r = pt.raw;
                  const lines = [
                    `${r.date} — ${pt.x} mi @ ${formatPaceMinSec(pt.y)}`,
                    `Duration: ${r.durationMin} min${r.elevationFt ? ' • +' + r.elevationFt + ' ft' : ''}`,
                  ];
                  if (r.notes) lines.push(r.notes);
                  return lines;
                },
              },
            },
          },
          scales: {
            x: {
              title: { display: true, text: 'Distance (miles)', color: colors.text },
              grid: { color: colors.grid },
              ticks: { color: colors.text, callback: (v) => `${v} mi` },
            },
            y: {
              reverse: true, // Faster paces (lower min/mi) appear higher!
              title: { display: true, text: 'Pace (faster ↑)', color: colors.text },
              grid: { color: colors.grid },
              ticks: { color: colors.text, callback: (v) => formatPaceMinSec(v).replace(' /mi', '') },
            },
          },
        },
      });
    }
  }

  function renderRunningElevation(filteredRuns, data, settings) {
    const root = document.getElementById('runningElevationRoot');
    if (!root) return;

    const elevRuns = filteredRuns.filter((r) => (Number(r.elevationFt) || 0) > 0);
    const totalGain = Math.round(elevRuns.reduce((s, r) => s + (Number(r.elevationFt) || 0), 0));
    const totalDistForElev = elevRuns.reduce((s, r) => s + (Number(r.distanceMi) || 0), 0);
    const avgGain = elevRuns.length ? Math.round(totalGain / elevRuns.length) : 0;
    const ftPerMi = totalDistForElev > 0 ? Math.round(totalGain / totalDistForElev) : 0;
    const hilliest = elevRuns.reduce((best, r) => (!best || r.elevationFt > best.elevationFt ? r : best), null);

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">Elevation Analysis</h2>
          <p class="card-subtitle">Total climbing, grade ratio (ft/mi), and monthly vs. distance elevation breakdown.</p>
        </div>
        <div class="segmented is-compact" role="group" aria-label="Elevation Chart Mode">
          <button type="button" class="segmented-btn ${dashState.runElevMode === 'monthly' ? 'is-active' : ''}" data-elev-mode="monthly">By Month</button>
          <button type="button" class="segmented-btn ${dashState.runElevMode === 'scatter' ? 'is-active' : ''}" data-elev-mode="scatter">vs. Distance</button>
        </div>
      </div>

      <div class="stat-grid">
        <div class="stat-tile">
          <div class="stat-label">Total Elevation Gain</div>
          <div class="stat-value" style="color:var(--accent-strong);">${totalGain.toLocaleString()} <span class="stat-denom">ft</span></div>
          <div class="stat-sub">${elevRuns.length} runs with elevation</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Avg Gain / Run</div>
          <div class="stat-value">${avgGain.toLocaleString()} <span class="stat-denom">ft</span></div>
          <div class="stat-sub">Average climb</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Climbing Ratio</div>
          <div class="stat-value">${ftPerMi} <span class="stat-denom">ft/mi</span></div>
          <div class="stat-sub">Hilliness index</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Hilliest Run</div>
          <div class="stat-value">${hilliest ? hilliest.elevationFt.toLocaleString() : 0} <span class="stat-denom">ft</span></div>
          <div class="stat-sub">${hilliest ? `${hilliest.distanceMi} mi on ${hilliest.date}` : '—'}</div>
        </div>
      </div>

      ${
        elevRuns.length === 0
          ? '<p class="field-hint" style="margin-top:12px;">No elevation gain data yet for these runs. Re-import from Samsung Health CSV / GPX or enter Elevation Gain (ft) when logging runs.</p>'
          : '<div class="chart-wrap" style="margin-top:16px;"><canvas id="runningElevationChart" aria-label="Elevation Analysis Chart"></canvas></div>'
      }
    `;

    root.querySelectorAll('[data-elev-mode]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.runElevMode = btn.getAttribute('data-elev-mode');
        renderRunningElevation(filteredRuns, data, settings);
      });
    });

    destroyChart('runElevation');
    const canvas = document.getElementById('runningElevationChart');
    if (canvas && elevRuns.length > 0 && typeof global.Chart !== 'undefined') {
      const colors = getChartColors();

      if (dashState.runElevMode === 'scatter') {
        const pts = elevRuns
          .filter((r) => (Number(r.distanceMi) || 0) > 0)
          .map((r) => ({ x: Number(r.distanceMi), y: Number(r.elevationFt), raw: r }));
        dashState.charts.runElevation = new global.Chart(canvas.getContext('2d'), {
          type: 'scatter',
          data: {
            datasets: [
              {
                label: 'Elevation Gain vs. Distance',
                data: pts,
                backgroundColor: colors.elevBar,
                borderColor: colors.elevHover,
                pointRadius: 5,
                pointHoverRadius: 7,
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
                    const r = ctx.raw.raw;
                    const ratio = r.distanceMi > 0 ? Math.round(r.elevationFt / r.distanceMi) : 0;
                    return `${r.date}: +${r.elevationFt} ft over ${r.distanceMi} mi (${ratio} ft/mi)`;
                  },
                },
              },
            },
            scales: {
              x: {
                title: { display: true, text: 'Distance (mi)', color: colors.text },
                grid: { color: colors.grid },
                ticks: { color: colors.text, callback: (v) => `${v} mi` },
              },
              y: {
                beginAtZero: true,
                title: { display: true, text: 'Elevation Gain (ft)', color: colors.text },
                grid: { color: colors.grid },
                ticks: { color: colors.text, callback: (v) => `${v} ft` },
              },
            },
          },
        });
      } else {
        // Monthly Elevation Gain bar chart (latest 12 active months within filtered range)
        const map = {};
        elevRuns.forEach((r) => {
          const ym = String(r.date || '').slice(0, 7);
          if (!/^\d{4}-\d{2}$/.test(ym)) return;
          map[ym] = (map[ym] || 0) + (Number(r.elevationFt) || 0);
        });
        const keys = Object.keys(map).sort().slice(-12);
        const labels = keys.map((ym) => `${MONTH_NAMES[Number(ym.slice(5, 7)) - 1]} '${ym.slice(2, 4)}`);
        const series = keys.map((ym) => Math.round(map[ym]));

        dashState.charts.runElevation = new global.Chart(canvas.getContext('2d'), {
          type: 'bar',
          data: {
            labels,
            datasets: [
              {
                label: 'Elevation Gain (ft)',
                data: series.map((v) => Math.round(v)),
                backgroundColor: colors.elevBar,
                hoverBackgroundColor: colors.elevHover,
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
                callbacks: { label: (ctx) => `+${ctx.parsed.y.toLocaleString()} ft` },
              },
            },
            scales: {
              x: { grid: { display: false }, ticks: { color: colors.text, font: { size: 11 } } },
              y: {
                beginAtZero: true,
                grid: { color: colors.grid },
                ticks: { color: colors.text, callback: (v) => `${Number(v).toLocaleString()} ft` },
              },
            },
          },
        });
      }
    }
  }

  /* ==========================================================================
     3. SWIMMING TAB (Swim-Only Heatmap + Swim General Cardio Tracker)
     ========================================================================== */

  function renderSwimmingTab(data, settings) {
    const allSwimsAny = (data.cardio || []).filter((c) => isSwimActivity(c.activity));
    const swimYears = getYearsFromRows(allSwimsAny, [2027, 2026]);
    const personSwims = allSwimsAny.filter((c) => dashState.swimPerson === 'All' || c.person === dashState.swimPerson);
    const swimTimeline = buildMonthTimeline(personSwims);
    const swimWin = resolveRangeWindow('swimTracker', dashState.swimPerson, swimTimeline, null);

    if (!dashState.swimHeatmapYear || !swimYears.includes(dashState.swimHeatmapYear)) {
      dashState.swimHeatmapYear = getLatestDataYear(personSwims.length ? personSwims : allSwimsAny, 2027);
    }

    renderSwimmingHeatmap(personSwims, swimYears, data, settings);

    const trackerSwims = filterRowsByYM(personSwims, swimWin.startYM, swimWin.endYM);

    renderScopedCardioTracker({
      rootId: 'swimmingCardioTrackerRoot',
      chartKey: 'swimTracker',
      title: 'General Cardio Tracker — Swimming',
      subtitle: 'All uploaded Swim workouts across every year (meters, miles, /100m pace & history).',
      rows: trackerSwims,
      allSportRows: personSwims,
      isSwim: true,
      accentRgba: getChartColors().swimBar,
      accentHover: getChartColors().swimHover,
      accentTextVar: 'var(--cardio-strong)',
      badgeClass: 'badge-cardio',
      metric: dashState.swimTrackerMetric,
      search: dashState.swimTrackerSearch,
      limit: dashState.swimTrackerLimit,
      yearLabel: swimWin.isAllTime ? 'All Time' : `${swimWin.startLabel} — ${swimWin.endLabel}`,
      showOwnFilters: true,
      selectedPerson: dashState.swimPerson,
      rangeSlider: { id: 'swimTrackerSlider', rangeKey: 'swimTracker', timeline: swimTimeline, win: swimWin },
      settings,
      onUpdate: (patch) => {
        if (patch.person !== undefined) dashState.swimPerson = patch.person;
        if (patch.metric !== undefined) dashState.swimTrackerMetric = patch.metric;
        if (patch.search !== undefined) dashState.swimTrackerSearch = patch.search;
        if (patch.limit !== undefined) dashState.swimTrackerLimit = patch.limit;
        renderSwimmingTab(data, settings);
      },
    });
  }

  function renderSwimmingHeatmap(personSwims, swimYears, data, settings) {
    const root = document.getElementById('swimmingHeatmapRoot');
    if (!root) return;

    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);
    const year = dashState.swimHeatmapYear || 2027;
    const prefix = `${year}-`;
    const allDays = getYearDays(year);
    const byDay = {};
    let totalMeters = 0;
    let totalMins = 0;
    let latestDate = null;

    personSwims.forEach((s) => {
      if (!s.date || !s.date.startsWith(prefix)) return;
      if (!byDay[s.date]) byDay[s.date] = { meters: 0, miles: 0, mins: 0, items: [] };
      const mi = Number(s.distanceMi) || 0;
      const meters = Math.round(mi * 1609.344);
      const min = Number(s.durationMin) || 0;
      byDay[s.date].meters += meters;
      byDay[s.date].miles += mi;
      byDay[s.date].mins += min;
      byDay[s.date].items.push(`Swim — ${meters.toLocaleString()} m (${mi} mi, ${min} min${s.pace ? ', ' + s.pace : ''})`);
      totalMeters += meters;
      totalMins += min;
      if (!latestDate || s.date > latestDate) latestDate = s.date;
    });

    const swimDays = Object.keys(byDay).length;
    const streaks = computeStreaks(allDays, (iso) => Boolean(byDay[iso]), latestDate, year);
    const activeDate =
      (dashState.swimHeatmapSelectedDate && dashState.swimHeatmapSelectedDate.startsWith(prefix) && dashState.swimHeatmapSelectedDate) ||
      latestDate ||
      allDays[0];
    dashState.swimHeatmapSelectedDate = activeDate;

    const renderSwimDayBox = (iso) => {
      const d = byDay[iso];
      if (!d) return `<div class="day-detail-top"><strong>${escapeHtml(formatNiceDate(iso))}</strong><span class="badge">No Swim</span></div>`;
      return `
        <div class="day-detail-top">
          <strong>${escapeHtml(formatNiceDate(iso))} — ${d.meters.toLocaleString()} m (${Math.round(d.mins)} min)</strong>
          <span class="badge badge-cardio">🏊 Swim Day</span>
        </div>
        <ul class="day-detail-list">${d.items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
      `;
    };

    const gridHtml = buildHeatmapGridHTML(
      year,
      allDays,
      (iso) => {
        const d = byDay[iso];
        if (!d) return { level: '0', title: `${iso}: Rest` };
        const lvl = d.meters >= 1500 ? '3' : d.meters >= 800 ? '2' : '1';
        return { level: lvl, title: `${iso}: ${d.meters.toLocaleString()} m (${Math.round(d.mins)} min)` };
      },
      activeDate,
      'swimHeatmapGrid'
    );

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">Swimming Consistency Heatmap (${year})</h2>
          <p class="card-subtitle">Daily swim calendar shaded by meters swum.</p>
        </div>
        <div class="dash-controls-row">
          <div class="segmented is-compact" role="group" aria-label="Swim Person Filter">
            <button type="button" class="segmented-btn ${dashState.swimPerson === 'Me' ? 'is-active' : ''}" data-swim-person="Me">${escapeHtml(meLabel)}</button>
            <button type="button" class="segmented-btn ${dashState.swimPerson === 'Her' ? 'is-active' : ''}" data-swim-person="Her">${escapeHtml(herLabel)}</button>
            <button type="button" class="segmented-btn ${dashState.swimPerson === 'All' ? 'is-active' : ''}" data-swim-person="All">All</button>
          </div>
        </div>
      </div>

      ${buildYearSliderHTML('swimHeatmapYearSlider', swimYears, year)}

      <div class="stat-grid">
        <div class="stat-tile">
          <div class="stat-label">Swim Days (${year})</div>
          <div class="stat-value" style="color:var(--cardio-strong);">${swimDays}</div>
          <div class="stat-sub">Sessions logged</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">${year} Distance</div>
          <div class="stat-value">${totalMeters.toLocaleString()} <span class="stat-denom">m</span></div>
          <div class="stat-sub">${Math.round((totalMeters / 1609.344) * 10) / 10} mi</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Longest Streak</div>
          <div class="stat-value">${streaks.longest} <span class="stat-denom">days</span></div>
          <div class="stat-sub">Consecutive swim days</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Swim Time</div>
          <div class="stat-value">${Math.round((totalMins / 60) * 10) / 10} <span class="stat-denom">hrs</span></div>
          <div class="stat-sub">${Math.round(totalMins)} total mins</div>
        </div>
      </div>

      <div class="heatmap-wrap hm-theme-swim">
        ${gridHtml}
        <div class="heatmap-legend">
          <span>Tap any square for swim details</span>
          <div class="legend-swatches">
            <span>0</span><span class="legend-box" style="background:var(--hm-0)"></span>
            <span>&lt;800m</span><span class="legend-box" style="background:var(--hm-1)"></span>
            <span>800–1500m</span><span class="legend-box" style="background:var(--hm-2)"></span>
            <span>1500m+</span><span class="legend-box" style="background:var(--hm-3)"></span>
          </div>
        </div>
        <div id="swimHeatmapDayDetail" class="day-detail-box">${renderSwimDayBox(activeDate)}</div>
      </div>
    `;

    root.querySelectorAll('[data-swim-person]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.swimPerson = btn.getAttribute('data-swim-person');
        renderSwimmingTab(data, settings);
      });
    });

    bindYearSlider(root, 'swimHeatmapYearSlider', swimYears, (yr) => {
      dashState.swimHeatmapYear = yr;
      dashState.swimHeatmapSelectedDate = null;
      renderSwimmingHeatmap(personSwims, swimYears, data, settings);
    });

    root.querySelector('#swimHeatmapGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.hm-cell[data-date]');
      if (!btn) return;
      const iso = btn.getAttribute('data-date');
      dashState.swimHeatmapSelectedDate = iso;
      root.querySelectorAll('.hm-cell.is-selected').forEach((el) => el.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      const box = root.querySelector('#swimHeatmapDayDetail');
      if (box) box.innerHTML = renderSwimDayBox(iso);
    });
  }

  /* ==========================================================================
     SHARED SCOPED GENERAL CARDIO TRACKER (Used on Running & Swimming Tabs)
     ========================================================================== */

  function renderScopedCardioTracker(opts) {
    const root = document.getElementById(opts.rootId);
    if (!root) return;

    const meLabel = App.Storage.formatPersonLabel('Me', opts.settings);
    const herLabel = App.Storage.formatPersonLabel('Her', opts.settings);
    const searchQ = (opts.search || '').trim().toLowerCase();

    const filtered = (opts.rows || [])
      .filter((c) => {
        if (!searchQ) return true;
        const hay = `${c.date} ${c.activity} ${c.notes} ${c.source} ${c.person}`.toLowerCase();
        return hay.includes(searchQ);
      })
      .sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));

    const totalSessions = filtered.length;
    const totalMiles = filtered.reduce((sum, c) => sum + (Number(c.distanceMi) || 0), 0);
    const totalMins = filtered.reduce((sum, c) => sum + (Number(c.durationMin) || 0), 0);
    const totalMilesRounded = Math.round(totalMiles * 10) / 10;
    const totalHoursRounded = Math.round((totalMins / 60) * 10) / 10;
    const avgMins = totalSessions ? Math.round((totalMins / totalSessions) * 10) / 10 : 0;
    const avgMiles = totalSessions ? Math.round((totalMiles / totalSessions) * 100) / 100 : 0;
    const totalMeters = Math.round(totalMiles * 1609.344);

    const yearsInFiltered = Array.from(
      new Set(filtered.map((c) => String(c.date || '').slice(0, 4)).filter((y) => /^\d{4}$/.test(y)))
    ).sort();
    const useYearlyBuckets = opts.yearLabel === 'All Time' && yearsInFiltered.length > 1;

    let chartLabels = [];
    let chartValues = [];
    let chartCounts = [];

    if (useYearlyBuckets) {
      chartLabels = yearsInFiltered;
      const byYear = {};
      yearsInFiltered.forEach((y) => (byYear[y] = { distance: 0, duration: 0, sessions: 0 }));
      filtered.forEach((c) => {
        const y = String(c.date || '').slice(0, 4);
        if (!byYear[y]) return;
        byYear[y].distance += Number(c.distanceMi) || 0;
        byYear[y].duration += Number(c.durationMin) || 0;
        byYear[y].sessions += 1;
      });
      chartValues = yearsInFiltered.map((y) => Math.round(byYear[y][opts.metric] * 10) / 10);
      chartCounts = yearsInFiltered.map((y) => byYear[y].sessions);
    } else {
      chartLabels = MONTH_NAMES;
      const byMonth = Array.from({ length: 12 }, () => ({ distance: 0, duration: 0, sessions: 0 }));
      filtered.forEach((c) => {
        const m = Number(String(c.date || '').slice(5, 7)) - 1;
        if (m < 0 || m > 11) return;
        byMonth[m].distance += Number(c.distanceMi) || 0;
        byMonth[m].duration += Number(c.durationMin) || 0;
        byMonth[m].sessions += 1;
      });
      chartValues = byMonth.map((m) => Math.round(m[opts.metric] * 10) / 10);
      chartCounts = byMonth.map((m) => m.sessions);
    }

    const visibleRows = filtered.slice(0, opts.limit);
    const hasMore = filtered.length > visibleRows.length;
    const canvasId = `${opts.rootId}_canvas`;

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">${escapeHtml(opts.title)}</h2>
          <p class="card-subtitle">${escapeHtml(opts.subtitle)}</p>
        </div>
        ${
          opts.showOwnFilters
            ? `<div class="segmented is-compact">
                 <button type="button" class="segmented-btn ${opts.selectedPerson === 'Me' ? 'is-active' : ''}" data-sc-person="Me">${escapeHtml(meLabel)}</button>
                 <button type="button" class="segmented-btn ${opts.selectedPerson === 'Her' ? 'is-active' : ''}" data-sc-person="Her">${escapeHtml(herLabel)}</button>
                 <button type="button" class="segmented-btn ${opts.selectedPerson === 'All' ? 'is-active' : ''}" data-sc-person="All">All</button>
               </div>`
            : `<div class="segmented is-compact" role="group" aria-label="Chart Metric">
                 <button type="button" class="segmented-btn ${opts.metric === 'distance' ? 'is-active' : ''}" data-sc-metric="distance">Distance</button>
                 <button type="button" class="segmented-btn ${opts.metric === 'duration' ? 'is-active' : ''}" data-sc-metric="duration">Minutes</button>
                 <button type="button" class="segmented-btn ${opts.metric === 'sessions' ? 'is-active' : ''}" data-sc-metric="sessions">Sessions</button>
               </div>`
        }
      </div>

      ${opts.rangeSlider ? buildMonthRangeSliderHTML(opts.rangeSlider.id, opts.rangeSlider.timeline, opts.rangeSlider.win) : ''}

      ${
        opts.showOwnFilters
          ? `<div class="cardio-toolbar" style="margin-bottom:12px;">
               <div class="field" style="min-width:220px;">
                 <span class="field-label">Chart Metric</span>
                 <div class="segmented is-compact" role="group" aria-label="Chart Metric">
                   <button type="button" class="segmented-btn ${opts.metric === 'distance' ? 'is-active' : ''}" data-sc-metric="distance">Distance</button>
                   <button type="button" class="segmented-btn ${opts.metric === 'duration' ? 'is-active' : ''}" data-sc-metric="duration">Minutes</button>
                   <button type="button" class="segmented-btn ${opts.metric === 'sessions' ? 'is-active' : ''}" data-sc-metric="sessions">Sessions</button>
                 </div>
               </div>
             </div>`
          : ''
      }

      <div class="stat-grid">
        <div class="stat-tile">
          <div class="stat-label">Workouts</div>
          <div class="stat-value" style="color:${opts.accentTextVar};">${totalSessions.toLocaleString()}</div>
          <div class="stat-sub">${escapeHtml(opts.yearLabel)}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Total Distance</div>
          <div class="stat-value">${opts.isSwim ? totalMeters.toLocaleString() : totalMilesRounded.toLocaleString()} <span class="stat-denom">${opts.isSwim ? 'm' : 'mi'}</span></div>
          <div class="stat-sub">${opts.isSwim ? `${totalMilesRounded} mi total` : `${avgMiles} mi avg`}</div>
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
          ? `<div class="chart-wrap" style="margin-top:16px;"><canvas id="${canvasId}"></canvas></div>`
          : ''
      }

      <div class="recent-block">
        <div class="cardio-log-header">
          <span class="recent-header" style="margin:0;">Workout Log (${filtered.length.toLocaleString()})</span>
          <input type="search" class="input cardio-search-input" data-sc-search placeholder="Search date or notes..." value="${escapeHtml(opts.search)}" />
        </div>
        <div class="entry-list">
          ${
            visibleRows.length === 0
              ? '<div class="field-hint">No matching workouts logged yet.</div>'
              : visibleRows
                  .map((c) => {
                    const distText = c.distanceMi
                      ? opts.isSwim
                        ? `${Math.round(c.distanceMi * 1609.344).toLocaleString()} m (${c.distanceMi} mi)`
                        : `${c.distanceMi} mi`
                      : '';
                    const elevText = c.elevationFt ? ` • +${c.elevationFt} ft` : '';
                    return `
                      <div class="entry-item">
                        <div class="entry-main">
                          <div class="entry-title">${escapeHtml(c.activity)}${distText ? ' — ' + escapeHtml(distText) : ''} (${c.durationMin} min)</div>
                          <div class="entry-meta">${escapeHtml(c.date)} • ${escapeHtml(App.Storage.formatPersonLabel(c.person, opts.settings))}${c.pace ? ' • ' + escapeHtml(c.pace) : ''}${elevText}${c.notes ? ' • ' + escapeHtml(c.notes) : ''}</div>
                        </div>
                        <span class="badge ${c.source === 'Watch' ? opts.badgeClass : ''}">${c.source === 'Watch' ? '⌚ Watch' : 'Manual'}</span>
                      </div>
                    `;
                  })
                  .join('')
          }
        </div>
        ${
          hasMore
            ? `<div class="cardio-more-row">
                 <button type="button" class="btn btn-secondary" data-sc-more>Show 25 More (${visibleRows.length} of ${filtered.length})</button>
                 <button type="button" class="btn btn-ghost" data-sc-all>Show All (${filtered.length})</button>
               </div>`
            : ''
        }
      </div>
    `;

    root.querySelectorAll('[data-sc-person]').forEach((btn) => {
      btn.addEventListener('click', () => opts.onUpdate({ person: btn.getAttribute('data-sc-person'), limit: 25 }));
    });
    if (opts.rangeSlider) {
      bindMonthRangeSlider(root, {
        id: opts.rangeSlider.id,
        rangeKey: opts.rangeSlider.rangeKey,
        timeline: opts.rangeSlider.timeline,
        onCommit: () => opts.onUpdate({ limit: 25 }),
      });
    }
    root.querySelectorAll('[data-sc-metric]').forEach((btn) => {
      btn.addEventListener('click', () => opts.onUpdate({ metric: btn.getAttribute('data-sc-metric') }));
    });
    root.querySelector('[data-sc-search]')?.addEventListener('input', (e) => {
      opts.onUpdate({ search: e.target.value, limit: 25 });
      const el = root.querySelector('[data-sc-search]');
      if (el) {
        el.focus();
        el.setSelectionRange(el.value.length, el.value.length);
      }
    });
    root.querySelector('[data-sc-more]')?.addEventListener('click', () => opts.onUpdate({ limit: opts.limit + 25 }));
    root.querySelector('[data-sc-all]')?.addEventListener('click', () => opts.onUpdate({ limit: filtered.length }));

    destroyChart(opts.chartKey);
    const canvas = document.getElementById(canvasId);
    if (canvas && totalSessions > 0 && typeof global.Chart !== 'undefined') {
      const colors = getChartColors();
      const unitMap = { distance: ' mi', duration: ' min', sessions: ' workouts' };
      const unit = unitMap[opts.metric] || '';

      dashState.charts[opts.chartKey] = new global.Chart(canvas.getContext('2d'), {
        type: 'bar',
        data: {
          labels: chartLabels,
          datasets: [
            {
              label: opts.metric,
              data: chartValues,
              backgroundColor: opts.accentRgba,
              hoverBackgroundColor: opts.accentHover,
              borderRadius: 6,
              maxBarThickness: 36,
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
                  if (opts.metric === 'sessions') return `${ctx.parsed.y} workouts`;
                  return `${ctx.parsed.y.toLocaleString()}${unit} (${chartCounts[idx]} workouts)`;
                },
              },
            },
          },
          scales: {
            x: { grid: { display: false }, ticks: { color: colors.text, font: { size: 11, weight: '600' } } },
            y: {
              beginAtZero: true,
              grid: { color: colors.grid },
              ticks: {
                color: colors.text,
                callback: (v) => `${Number(v).toLocaleString()}${opts.metric === 'sessions' ? '' : unit}`,
              },
            },
          },
        },
      });
    }
  }

  /* ==========================================================================
     4. LIFTING TAB (Lifting-Only Heatmap + Strength Trends)
     ========================================================================== */

  function renderLiftingTab(data, settings) {
    renderLiftingHeatmap(data, settings);
    renderStrengthSection(data, settings);
  }

  function renderLiftingHeatmap(data, settings) {
    const root = document.getElementById('liftingHeatmapRoot');
    if (!root) return;

    const weights = data.weights || [];
    const years = getYearsFromRows(weights, [2027, 2026]);
    if (!dashState.liftHeatmapYear || !years.includes(dashState.liftHeatmapYear)) {
      dashState.liftHeatmapYear = getLatestDataYear(weights, 2027);
    }

    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);
    const year = dashState.liftHeatmapYear;
    const prefix = `${year}-`;
    const allDays = getYearDays(year);

    const ledgers = { Me: {}, Her: {} };
    weights.forEach((w) => {
      if (!w.date || !w.date.startsWith(prefix)) return;
      const p = w.person === 'Her' ? 'Her' : 'Me';
      if (!ledgers[p][w.date]) ledgers[p][w.date] = { lifts: 0, sets: 0, vol: 0, items: [] };
      const d = ledgers[p][w.date];
      d.lifts += 1;
      d.sets += Number(w.sets) || 0;
      d.vol += (Number(w.weight) || 0) * (Number(w.sets) || 0) * (Number(w.reps) || 0);
      d.items.push(`${w.exercise} — ${w.weight} lbs × ${w.sets}×${w.reps}${w.notes ? ' (' + w.notes + ')' : ''}`);
    });

    const dayRec = {};
    let gymDays = 0;
    let totalSets = 0;
    let totalVol = 0;
    let latestDate = null;

    allDays.forEach((iso) => {
      const m = ledgers.Me[iso];
      const h = ledgers.Her[iso];
      let hit = false;
      let count = 0;
      if (dashState.liftHeatmapFilter === 'Me') {
        hit = Boolean(m);
        count = m ? m.lifts : 0;
        if (m) {
          totalSets += m.sets;
          totalVol += m.vol;
        }
      } else if (dashState.liftHeatmapFilter === 'Her') {
        hit = Boolean(h);
        count = h ? h.lifts : 0;
        if (h) {
          totalSets += h.sets;
          totalVol += h.vol;
        }
      } else {
        hit = Boolean(m && h);
        count = hit ? m.lifts + h.lifts : 0;
        if (m) {
          totalSets += m.sets;
          totalVol += m.vol;
        }
        if (h) {
          totalSets += h.sets;
          totalVol += h.vol;
        }
      }

      if (hit) {
        gymDays += 1;
        latestDate = iso;
      } else if (dashState.liftHeatmapFilter === 'Together' && (m || h)) {
        latestDate = iso;
      }

      const level = hit
        ? count >= 3
          ? '3'
          : count >= 2
          ? '2'
          : '1'
        : dashState.liftHeatmapFilter === 'Together' && (m || h)
        ? 'partial'
        : '0';

      dayRec[iso] = { iso, hit, level, me: m || null, her: h || null };
    });

    const streaks = computeStreaks(allDays, (iso) => dayRec[iso].hit, latestDate, year);
    const activeDate =
      (dashState.liftHeatmapSelectedDate && dashState.liftHeatmapSelectedDate.startsWith(prefix) && dashState.liftHeatmapSelectedDate) ||
      latestDate ||
      allDays[0];
    dashState.liftHeatmapSelectedDate = activeDate;

    const renderLiftDayBox = (iso) => {
      const r = dayRec[iso];
      if (!r) return '';
      if (dashState.liftHeatmapFilter === 'Together') {
        const meHtml = r.me ? r.me.items.map((i) => `<li>${escapeHtml(i)}</li>`).join('') : '<li class="field-hint">Rest</li>';
        const herHtml = r.her ? r.her.items.map((i) => `<li>${escapeHtml(i)}</li>`).join('') : '<li class="field-hint">Rest</li>';
        return `
          <div class="day-detail-top"><strong>${escapeHtml(formatNiceDate(iso))}</strong><span class="badge ${r.hit ? 'badge-strength' : ''}">${r.hit ? '🏋️ Both Lifted' : 'Rest / Single'}</span></div>
          <div class="day-detail-cols">
            <div><div class="day-detail-person"><strong>${escapeHtml(meLabel)}</strong></div><ul class="day-detail-list">${meHtml}</ul></div>
            <div><div class="day-detail-person"><strong>${escapeHtml(herLabel)}</strong></div><ul class="day-detail-list">${herHtml}</ul></div>
          </div>
        `;
      }
      const d = dashState.liftHeatmapFilter === 'Her' ? r.her : r.me;
      if (!d) return `<div class="day-detail-top"><strong>${escapeHtml(formatNiceDate(iso))}</strong><span class="badge">Rest Day</span></div>`;
      return `
        <div class="day-detail-top">
          <strong>${escapeHtml(formatNiceDate(iso))} — ${d.lifts} exercise${d.lifts === 1 ? '' : 's'} (${d.sets} sets)</strong>
          <span class="badge badge-strength">🏋️ Gym Day</span>
        </div>
        <ul class="day-detail-list">${d.items.map((i) => `<li>${escapeHtml(i)}</li>`).join('')}</ul>
      `;
    };

    const gridHtml = buildHeatmapGridHTML(
      year,
      allDays,
      (iso) => {
        const r = dayRec[iso];
        const d = dashState.liftHeatmapFilter === 'Her' ? r.her : r.me;
        const title = r.hit
          ? `${iso}: ${dashState.liftHeatmapFilter === 'Together' ? 'Both lifted' : d.lifts + ' lifts, ' + d.sets + ' sets'}`
          : `${iso}: Rest`;
        return { level: r.level, title };
      },
      activeDate,
      'liftHeatmapGrid'
    );

    root.innerHTML = `
      <div class="card-header">
        <div>
          <h2 class="card-title">Lifting Consistency Heatmap (${year})</h2>
          <p class="card-subtitle">Strength training days only — shaded by exercises logged.</p>
        </div>
        <div class="dash-controls-row">
          <div class="segmented is-compact" role="group" aria-label="Lifting Person Filter">
            <button type="button" class="segmented-btn ${dashState.liftHeatmapFilter === 'Her' ? 'is-active' : ''}" data-lift-hm="Her">${escapeHtml(herLabel)}</button>
            <button type="button" class="segmented-btn ${dashState.liftHeatmapFilter === 'Me' ? 'is-active' : ''}" data-lift-hm="Me">${escapeHtml(meLabel)}</button>
            <button type="button" class="segmented-btn ${dashState.liftHeatmapFilter === 'Together' ? 'is-active' : ''}" data-lift-hm="Together">Together</button>
          </div>
        </div>
      </div>

      ${buildYearSliderHTML('liftHeatmapYearSlider', years, year)}

      <div class="stat-grid">
        <div class="stat-tile">
          <div class="stat-label">Gym Days (${year})</div>
          <div class="stat-value" style="color:var(--strength-strong);">${gymDays}</div>
          <div class="stat-sub">Lifting sessions</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Total Sets</div>
          <div class="stat-value">${totalSets.toLocaleString()}</div>
          <div class="stat-sub">Logged in ${year}</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Total Volume</div>
          <div class="stat-value">${Math.round(totalVol / 1000).toLocaleString()}k <span class="stat-denom">lbs</span></div>
          <div class="stat-sub">${Math.round(totalVol).toLocaleString()} lbs moved</div>
        </div>
        <div class="stat-tile">
          <div class="stat-label">Longest Streak</div>
          <div class="stat-value">${streaks.longest} <span class="stat-denom">days</span></div>
          <div class="stat-sub">Consecutive lift days</div>
        </div>
      </div>

      <div class="heatmap-wrap hm-theme-lift">
        ${gridHtml}
        <div class="heatmap-legend">
          <span>Tap any square for lift details</span>
          <div class="legend-swatches">
            <span>Rest</span><span class="legend-box" style="background:var(--hm-0)"></span>
            <span>1 lift</span><span class="legend-box" style="background:var(--hm-1)"></span>
            <span>2 lifts</span><span class="legend-box" style="background:var(--hm-2)"></span>
            <span>3+ lifts</span><span class="legend-box" style="background:var(--hm-3)"></span>
          </div>
        </div>
        <div id="liftHeatmapDayDetail" class="day-detail-box">${renderLiftDayBox(activeDate)}</div>
      </div>
    `;

    root.querySelectorAll('[data-lift-hm]').forEach((btn) => {
      btn.addEventListener('click', () => {
        dashState.liftHeatmapFilter = btn.getAttribute('data-lift-hm');
        renderLiftingHeatmap(data, settings);
      });
    });

    bindYearSlider(root, 'liftHeatmapYearSlider', years, (yr) => {
      dashState.liftHeatmapYear = yr;
      dashState.liftHeatmapSelectedDate = null;
      renderLiftingHeatmap(data, settings);
    });

    root.querySelector('#liftHeatmapGrid')?.addEventListener('click', (e) => {
      const btn = e.target.closest('.hm-cell[data-date]');
      if (!btn) return;
      const iso = btn.getAttribute('data-date');
      dashState.liftHeatmapSelectedDate = iso;
      root.querySelectorAll('.hm-cell.is-selected').forEach((el) => el.classList.remove('is-selected'));
      btn.classList.add('is-selected');
      const box = root.querySelector('#liftHeatmapDayDetail');
      if (box) box.innerHTML = renderLiftDayBox(iso);
    });
  }

  function computeE1RM(weight, reps) {
    if (!weight || weight <= 0) return 0;
    if (!reps || reps <= 1) return Math.round(weight);
    return Math.round(weight * (1 + reps / 30));
  }

  function renderStrengthSection(data, settings) {
    const root = document.getElementById('liftingStrengthRoot');
    if (!root) return;

    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);
    const personWeights = (data.weights || []).filter((w) => w.person === dashState.strengthPerson);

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
          ? `<p class="field-hint">No gym lifts logged yet for ${escapeHtml(App.Storage.formatPersonLabel(dashState.strengthPerson, settings))}. Log a workout on the Home tab to see trends here.</p>`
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
      gradient.addColorStop(0, colors.strengthFillTop);
      gradient.addColorStop(1, colors.strengthFillBot);

      dashState.charts.strength = new global.Chart(ctx, {
        type: 'line',
        data: {
          labels: points.map((p) => p.date),
          datasets: [
            {
              label: metricLabels[dashState.strengthMetric],
              data: series,
              borderColor: colors.strengthLine,
              backgroundColor: gradient,
              fill: true,
              tension: 0.3,
              borderWidth: 3,
              pointRadius: 5,
              pointHoverRadius: 7,
              pointBackgroundColor: colors.strengthLine,
              pointBorderColor: colors.pointBorder,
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
            x: { grid: { display: false }, ticks: { color: colors.text, maxRotation: 40, autoSkip: true } },
            y: {
              grid: { color: colors.grid },
              ticks: { color: colors.text, callback: (v) => `${Number(v).toLocaleString()} lbs` },
            },
          },
        },
      });
    }
  }

  /* ==========================================================================
     View Dispatcher
     ========================================================================== */

  function renderView(viewName, data, settings) {
    if (viewName === 'overall') {
      renderOverallTab(data, settings);
    } else if (viewName === 'running') {
      renderRunningTab(data, settings);
    } else if (viewName === 'swimming') {
      renderSwimmingTab(data, settings);
    } else if (viewName === 'lifting') {
      renderLiftingTab(data, settings);
    }
  }

  App.Dashboard = {
    renderView,
    render: (data, settings) => renderView(App.State.view || 'running', data, settings),
  };
})(window);
