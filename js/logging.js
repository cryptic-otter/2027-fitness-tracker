/**
 * Quick-Log UI Controller for all 3 tabs:
 * 1. Gym Weights (Manual + "Copy Last Session")
 * 2. Cardio (Watch GPX/CSV Uploader + Manual Fallback + Live Pace)
 * 3. Supplemental / Shared (1-Tap Chips, Preset Durations, Me/Her/Both)
 */
(function (global) {
  'use strict';

  const App = (global.FitnessApp = global.FitnessApp || {});

  const uiState = {
    initialized: false,
    weightsPerson: null,
    cardioPerson: null,
    cardioSource: 'Manual',
    parsedWorkouts: [],
    parsedFormat: '',
    watchFilterType: 'run_swim', // 'run_swim' | 'all'
    watchFilterPeriod: 'all', // '30d' | '2027' | '2026' | 'all'
    suppPerson: 'Both',
    suppActivity: 'Walk',
    suppDuration: 30,
  };

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function sortNewestFirst(rows) {
    return rows.slice().sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
  }

  /* ==========================================================================
     1. GYM WEIGHTS TAB
     ========================================================================== */

  function findLastLift(weights, person, exercise) {
    const target = String(exercise || '').trim().toLowerCase();
    if (!target) return null;

    const matches = weights.filter(
      (w) =>
        String(w.person || '').toLowerCase() === String(person || '').toLowerCase() &&
        String(w.exercise || '').trim().toLowerCase() === target
    );

    if (!matches.length) return null;
    // Latest by date; tie-break by later array index (most recently logged)
    return matches.reduce((best, item, idx) => {
      if (!best) return { item, idx };
      const cmp = String(item.date || '').localeCompare(String(best.item.date || ''));
      if (cmp > 0 || (cmp === 0 && idx > best.idx)) {
        return { item, idx };
      }
      return best;
    }, null).item;
  }

  function getUniqueExercises(weights) {
    const set = new Set(App.Config.CORE_EXERCISES);
    (weights || []).forEach((w) => {
      if (w.exercise && String(w.exercise).trim()) {
        set.add(String(w.exercise).trim());
      }
    });
    return Array.from(set);
  }

  function renderWeightsTab(data, settings) {
    const root = document.getElementById('weightsTabRoot');
    if (!root) return;

    const person = uiState.weightsPerson || settings.defaultPerson || 'Me';
    uiState.weightsPerson = person;
    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);
    const exercises = getUniqueExercises(data.weights);

    const prevExercise = document.getElementById('wExercise')?.value || '';
    const prevDate = document.getElementById('wDate')?.value || App.Storage.getTodayISO();

    root.innerHTML = `
      <form id="weightsForm" class="form-grid" novalidate>
        <div class="form-row-2">
          <div class="field">
            <span class="field-label">Person</span>
            <div class="segmented is-compact" role="group" aria-label="Person">
              <button type="button" class="segmented-btn ${person === 'Me' ? 'is-active' : ''}" data-w-person="Me">${escapeHtml(meLabel)}</button>
              <button type="button" class="segmented-btn ${person === 'Her' ? 'is-active' : ''}" data-w-person="Her">${escapeHtml(herLabel)}</button>
            </div>
          </div>

          <label class="field">
            <span class="field-label">Date</span>
            <input type="date" id="wDate" class="input" value="${escapeHtml(prevDate)}" required />
          </label>
        </div>

        <div class="field">
          <div class="field-label">
            <span>Exercise</span>
            <button type="button" id="copyLastSessionBtn" class="btn btn-ghost copy-last-btn">
              📋 Copy Last Session
            </button>
          </div>
          <input
            type="text"
            id="wExercise"
            class="input"
            list="exerciseSuggestions"
            placeholder="e.g. Squat, Bench Press, Deadlift..."
            value="${escapeHtml(prevExercise)}"
            autocomplete="off"
            required
          />
          <datalist id="exerciseSuggestions">
            ${exercises.map((ex) => `<option value="${escapeHtml(ex)}"></option>`).join('')}
          </datalist>
          <div id="wLastSessionHint" class="last-session-hint">Select an exercise to preview or copy your last session.</div>
        </div>

        <div class="form-row-3">
          <label class="field">
            <span class="field-label">Weight (lbs)</span>
            <input type="number" id="wWeight" class="input" inputmode="decimal" step="0.5" min="0" placeholder="185" required />
          </label>
          <label class="field">
            <span class="field-label">Sets</span>
            <input type="number" id="wSets" class="input" inputmode="numeric" step="1" min="1" placeholder="3" required />
          </label>
          <label class="field">
            <span class="field-label">Reps</span>
            <input type="number" id="wReps" class="input" inputmode="numeric" step="1" min="1" placeholder="8" required />
          </label>
        </div>

        <label class="field">
          <span class="field-label">Notes (optional)</span>
          <input type="text" id="wNotes" class="input" placeholder="RPE, tempo, belt, PR..." />
        </label>

        <button type="submit" id="wSubmitBtn" class="btn btn-primary btn-block">Log Weight Set</button>
      </form>

      <div class="recent-block">
        <div class="recent-header">Recent Lifts</div>
        <div id="weightsRecentList" class="entry-list"></div>
      </div>
    `;

    bindWeightsEvents(data, settings);
    updateLastSessionHint(data);
    renderWeightsRecent(data.weights, settings);
  }

  function updateLastSessionHint(data) {
    const hint = document.getElementById('wLastSessionHint');
    const copyBtn = document.getElementById('copyLastSessionBtn');
    const exInput = document.getElementById('wExercise');
    if (!hint || !exInput) return;

    const exercise = exInput.value.trim();
    if (!exercise) {
      hint.textContent = 'Select or type an exercise to preview or copy your last session.';
      hint.classList.remove('has-match');
      if (copyBtn) copyBtn.disabled = false;
      return;
    }

    const last = findLastLift(data.weights, uiState.weightsPerson, exercise);
    if (last) {
      hint.textContent = `Last (${last.date}): ${last.weight} lbs × ${last.sets}×${last.reps}${last.notes ? ' — ' + last.notes : ''}`;
      hint.classList.add('has-match');
      if (copyBtn) copyBtn.disabled = false;
    } else {
      hint.textContent = `No previous "${exercise}" session found for ${App.Storage.formatPersonLabel(uiState.weightsPerson)}.`;
      hint.classList.remove('has-match');
    }
  }

  function renderWeightsRecent(weights, settings) {
    const list = document.getElementById('weightsRecentList');
    if (!list) return;
    const recent = sortNewestFirst(weights).slice(0, 3);
    if (!recent.length) {
      list.innerHTML = '<div class="field-hint">No lifts logged yet.</div>';
      return;
    }

    list.innerHTML = recent
      .map(
        (w) => `
        <div class="entry-item">
          <div class="entry-main">
            <div class="entry-title">${escapeHtml(w.exercise)} — ${w.weight} lbs × ${w.sets}×${w.reps}</div>
            <div class="entry-meta">${escapeHtml(w.date)} • ${escapeHtml(App.Storage.formatPersonLabel(w.person, settings))}${w.notes ? ' • ' + escapeHtml(w.notes) : ''}</div>
          </div>
          <span class="badge badge-strength">${Math.round(w.weight * w.sets * w.reps).toLocaleString()} vol</span>
        </div>
      `
      )
      .join('');
  }

  function bindWeightsEvents(data, settings) {
    document.querySelectorAll('[data-w-person]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.weightsPerson = btn.getAttribute('data-w-person');
        document.querySelectorAll('[data-w-person]').forEach((b) => {
          b.classList.toggle('is-active', b === btn);
        });
        updateLastSessionHint(App.State.data);
      });
    });

    const exInput = document.getElementById('wExercise');
    exInput?.addEventListener('input', () => updateLastSessionHint(App.State.data));

    document.getElementById('copyLastSessionBtn')?.addEventListener('click', () => {
      const exercise = (exInput?.value || '').trim();
      let match = exercise ? findLastLift(App.State.data.weights, uiState.weightsPerson, exercise) : null;

      // If no exercise typed yet, grab the most recent lift for this person
      if (!exercise && !match) {
        const personLifts = sortNewestFirst(
          App.State.data.weights.filter((w) => w.person === uiState.weightsPerson)
        );
        match = personLifts[0] || null;
      }

      if (!match) {
        App.UI.showToast(
          exercise
            ? `No previous "${exercise}" entry found to copy`
            : 'Type an exercise first (no prior lifts yet)',
          'error'
        );
        return;
      }

      if (exInput) exInput.value = match.exercise;
      const wEl = document.getElementById('wWeight');
      const sEl = document.getElementById('wSets');
      const rEl = document.getElementById('wReps');
      const nEl = document.getElementById('wNotes');
      if (wEl) wEl.value = match.weight;
      if (sEl) sEl.value = match.sets;
      if (rEl) rEl.value = match.reps;
      if (nEl) nEl.value = match.notes || '';

      updateLastSessionHint(App.State.data);
      App.UI.showToast(`Copied ${match.exercise} (${match.weight} lbs × ${match.sets}×${match.reps})`);
    });

    document.getElementById('weightsForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const date = document.getElementById('wDate')?.value || App.Storage.getTodayISO();
      const exercise = (document.getElementById('wExercise')?.value || '').trim();
      const weight = Number(document.getElementById('wWeight')?.value);
      const sets = Number(document.getElementById('wSets')?.value);
      const reps = Number(document.getElementById('wReps')?.value);
      const notes = (document.getElementById('wNotes')?.value || '').trim();

      if (!exercise || isNaN(weight) || weight < 0 || !sets || !reps) {
        App.UI.showToast('Please enter Exercise, Weight, Sets, and Reps.', 'error');
        return;
      }

      const entry = {
        date,
        person: uiState.weightsPerson,
        exercise,
        weight,
        sets,
        reps,
        notes,
      };

      const btn = document.getElementById('wSubmitBtn');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Saving...';
      }

      try {
        const res = await App.API.appendEntry('Weights', entry, App.State.settings);
        App.State.data = res.data;
        App.UI.showToast(`Logged ${exercise}: ${weight} lbs × ${sets}×${reps}`);
        App.UI.renderAll();
      } catch (err) {
        App.UI.showToast(err.message || 'Could not log lift', 'error');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Log Weight Set';
        }
      }
    });
  }

  /* ==========================================================================
     2. CARDIO TAB (WATCH GPX/CSV PARSER + MANUAL FALLBACK)
     ========================================================================== */

  function renderCardioTab(data, settings) {
    const root = document.getElementById('cardioTabRoot');
    if (!root) return;

    const person = uiState.cardioPerson || settings.defaultPerson || 'Me';
    uiState.cardioPerson = person;
    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);
    const activities = App.Config.CARDIO_ACTIVITIES.includes('Walk')
      ? App.Config.CARDIO_ACTIVITIES
      : App.Config.CARDIO_ACTIVITIES.concat(['Walk']);

    root.innerHTML = `
      <!-- Watch Upload Dropzone -->
      <div class="upload-section">
        <div id="cardioDropzone" class="dropzone" tabindex="0" role="button" aria-label="Upload GPX or CSV watch workout file">
          <input type="file" id="cardioFileInput" accept=".gpx,.csv,text/csv,application/gpx+xml" class="hidden" />
          <p class="dropzone-title">⌚ Drop Watch Export (.GPX or .CSV) or Tap to Browse</p>
          <p class="dropzone-sub">Parses Samsung Health, Health Connect, Strava &amp; GPX locally to auto-fill below.</p>
        </div>

        <div id="watchImportSummary" class="import-summary hidden">
          <div class="import-summary-top">
            <span id="watchImportText" class="import-summary-text"></span>
            <button type="button" id="clearWatchImportBtn" class="btn btn-ghost">Clear</button>
          </div>
          <div id="watchFilterControls" class="watch-filter-bar hidden">
            <div class="segmented is-compact" role="group" aria-label="Filter watch workouts">
              <button type="button" class="segmented-btn is-active" data-watch-type="run_swim">Runs &amp; Swims</button>
              <button type="button" class="segmented-btn" data-watch-type="all">All Types</button>
            </div>
            <select id="watchPeriodSelect" class="select year-select" aria-label="Filter watch timeframe">
              <option value="30d">Last 30 Days</option>
              <option value="2027">2027</option>
              <option value="2026">2026</option>
              <option value="all">All Dates</option>
            </select>
          </div>
          <div id="watchRowPickerWrap" class="hidden" style="margin-top:8px;">
            <label class="field">
              <span class="field-label" id="watchPickerLabel">Select a workout to auto-fill below:</span>
              <select id="watchRowPicker" class="select"></select>
            </label>
          </div>
          <div id="watchBatchWrap" class="watch-batch-row hidden">
            <button type="button" id="watchBatchImportBtn" class="btn btn-secondary btn-block"></button>
          </div>
        </div>
      </div>

      <div class="divider-label"><span>Workout Details (Auto-Filled or Manual)</span></div>

      <form id="cardioForm" class="form-grid" novalidate>
        <div class="form-row-2">
          <div class="field">
            <span class="field-label">Person</span>
            <div class="segmented is-compact" role="group" aria-label="Person">
              <button type="button" class="segmented-btn ${person === 'Me' ? 'is-active' : ''}" data-c-person="Me">${escapeHtml(meLabel)}</button>
              <button type="button" class="segmented-btn ${person === 'Her' ? 'is-active' : ''}" data-c-person="Her">${escapeHtml(herLabel)}</button>
            </div>
          </div>

          <label class="field">
            <span class="field-label">Date</span>
            <input type="date" id="cDate" class="input" value="${App.Storage.getTodayISO()}" required />
          </label>
        </div>

        <div class="form-row-2">
          <label class="field">
            <span class="field-label">Activity</span>
            <select id="cActivity" class="select">
              ${activities.map((act) => `<option value="${escapeHtml(act)}">${escapeHtml(act)}</option>`).join('')}
            </select>
          </label>

          <div class="field">
            <span class="field-label">Source</span>
            <div class="segmented is-compact" role="group" aria-label="Source">
              <button type="button" class="segmented-btn ${uiState.cardioSource === 'Manual' ? 'is-active' : ''}" data-c-source="Manual">Manual</button>
              <button type="button" class="segmented-btn ${uiState.cardioSource === 'Watch' ? 'is-active' : ''}" data-c-source="Watch">⌚ Watch</button>
            </div>
          </div>
        </div>

        <div class="form-row-3">
          <label class="field">
            <span class="field-label">Duration (min)</span>
            <input type="number" id="cDuration" class="input" inputmode="decimal" step="0.5" min="1" placeholder="40" required />
          </label>
          <label class="field">
            <span class="field-label">Distance (mi)</span>
            <input type="number" id="cDistance" class="input" inputmode="decimal" step="0.01" min="0" placeholder="4.5" />
          </label>
          <label class="field">
            <span class="field-label">Pace</span>
            <input type="text" id="cPace" class="input" placeholder="Auto" />
          </label>
        </div>

        <div class="form-row-2">
          <label class="field">
            <span class="field-label">Elevation Gain (ft, optional)</span>
            <input type="number" id="cElevation" class="input" inputmode="numeric" step="1" min="0" placeholder="e.g. 240" />
          </label>
          <label class="field">
            <span class="field-label">Notes (optional)</span>
            <input type="text" id="cNotes" class="input" placeholder="Route, weather, splits..." />
          </label>
        </div>

        <button type="submit" id="cSubmitBtn" class="btn btn-primary btn-block">Log Cardio Session</button>
      </form>

      <div class="recent-block">
        <div class="recent-header">Recent Cardio</div>
        <div id="cardioRecentList" class="entry-list"></div>
      </div>
    `;

    bindCardioEvents();
    renderCardioRecent(data.cardio, settings);
  }

  function applyCardioSourceUI(source) {
    uiState.cardioSource = source;
    document.querySelectorAll('[data-c-source]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-c-source') === source);
    });
  }

  function isRunOrSwim(activity) {
    const a = String(activity || '').toLowerCase();
    return a.includes('run') || a.includes('swim');
  }

  function isWorkoutAlreadyLogged(workout, person) {
    const existing = (App.State.data && App.State.data.cardio) || [];
    return existing.some(
      (c) =>
        c.date === workout.date &&
        c.person === person &&
        String(c.activity || '').toLowerCase() === String(workout.activity || '').toLowerCase() &&
        Math.abs((Number(c.durationMin) || 0) - (Number(workout.durationMin) || 0)) <= 0.6 &&
        Math.abs((Number(c.distanceMi) || 0) - (Number(workout.distanceMi) || 0)) <= 0.05
    );
  }

  function getFilteredWatchWorkouts() {
    const all = uiState.parsedWorkouts || [];
    const today = new Date();
    const cutoff30 = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 30);
    const cutoff30ISO = `${cutoff30.getFullYear()}-${String(cutoff30.getMonth() + 1).padStart(2, '0')}-${String(cutoff30.getDate()).padStart(2, '0')}`;

    return all.filter((w) => {
      if (uiState.watchFilterType === 'run_swim' && !isRunOrSwim(w.activity)) return false;
      if (uiState.watchFilterPeriod === '30d') return (w.date || '') >= cutoff30ISO;
      if (/^\d{4}$/.test(uiState.watchFilterPeriod)) {
        return (w.date || '').startsWith(`${uiState.watchFilterPeriod}-`);
      }
      return true;
    });
  }

  function refreshWatchPickerUI(autoFillFirst) {
    const summary = document.getElementById('watchImportSummary');
    const summaryText = document.getElementById('watchImportText');
    const filterBar = document.getElementById('watchFilterControls');
    const pickerWrap = document.getElementById('watchRowPickerWrap');
    const picker = document.getElementById('watchRowPicker');
    const pickerLabel = document.getElementById('watchPickerLabel');
    const batchWrap = document.getElementById('watchBatchWrap');
    const batchBtn = document.getElementById('watchBatchImportBtn');

    if (!summary || !uiState.parsedWorkouts.length) return;

    const total = uiState.parsedWorkouts.length;
    const runSwimCount = uiState.parsedWorkouts.filter((w) => isRunOrSwim(w.activity)).length;
    const filtered = getFilteredWatchWorkouts();
    const newUnlogged = filtered.filter((w) => !isWorkoutAlreadyLogged(w, uiState.cardioPerson));

    summary.classList.remove('hidden');

    if (total === 1) {
      filterBar?.classList.add('hidden');
      pickerWrap?.classList.add('hidden');
      batchWrap?.classList.add('hidden');
      if (summaryText) {
        summaryText.textContent = `✓ Parsed ${uiState.parsedFormat}: ${uiState.parsedWorkouts[0].summaryLabel}`;
      }
      if (autoFillFirst) fillCardioFormFromWorkout(uiState.parsedWorkouts[0]);
      return;
    }

    if (summaryText) {
      summaryText.textContent = `✓ Parsed ${uiState.parsedFormat}: ${runSwimCount} Runs & Swims (${total} total rows)`;
    }

    filterBar?.classList.remove('hidden');
    document.querySelectorAll('[data-watch-type]').forEach((btn) => {
      const t = btn.getAttribute('data-watch-type');
      btn.classList.toggle('is-active', t === uiState.watchFilterType);
      if (t === 'run_swim') btn.textContent = `Runs & Swims (${runSwimCount})`;
      if (t === 'all') btn.textContent = `All (${total})`;
    });
    const periodSel = document.getElementById('watchPeriodSelect');
    if (periodSel) {
      const years = Array.from(
        new Set(
          uiState.parsedWorkouts
            .map((w) => String(w.date || '').slice(0, 4))
            .filter((y) => /^\d{4}$/.test(y))
        )
      ).sort((a, b) => b.localeCompare(a));
      if (!years.includes('2027')) years.unshift('2027');

      periodSel.innerHTML =
        '<option value="30d">Last 30 Days</option>' +
        years.map((y) => `<option value="${y}">${y}</option>`).join('') +
        '<option value="all">All Dates</option>';
      periodSel.value = uiState.watchFilterPeriod;
    }

    if (pickerWrap && picker) {
      pickerWrap.classList.remove('hidden');
      const shown = filtered.slice(0, 150);
      if (pickerLabel) {
        pickerLabel.textContent =
          filtered.length > shown.length
            ? `Showing newest ${shown.length} of ${filtered.length} matching workouts — pick one to auto-fill:`
            : `Matching workouts (${filtered.length}) — pick one to auto-fill:`;
      }

      if (shown.length === 0) {
        picker.innerHTML = '<option value="">No workouts match this filter / timeframe</option>';
      } else {
        picker.innerHTML = shown
          .map((w, idx) => {
            const dup = isWorkoutAlreadyLogged(w, uiState.cardioPerson) ? ' [✓ Logged]' : '';
            return `<option value="${idx}">${escapeHtml(w.summaryLabel + dup)}</option>`;
          })
          .join('');
        if (autoFillFirst) {
          fillCardioFormFromWorkout(shown[0]);
        }
      }
    }

    if (batchWrap && batchBtn) {
      if (newUnlogged.length > 1) {
        const cap = Math.min(newUnlogged.length, 50);
        batchWrap.classList.remove('hidden');
        batchBtn.disabled = false;
        batchBtn.textContent =
          newUnlogged.length > 50
            ? `⚡ Batch Import Newest ${cap} of ${newUnlogged.length} Unlogged (${App.Storage.formatPersonLabel(uiState.cardioPerson)})`
            : `⚡ Batch Import ${newUnlogged.length} Unlogged Workouts (${App.Storage.formatPersonLabel(uiState.cardioPerson)})`;
      } else {
        batchWrap.classList.add('hidden');
      }
    }
  }

  function fillCardioFormFromWorkout(workout) {
    if (!workout) return;
    const setVal = (id, v) => {
      const el = document.getElementById(id);
      if (el && v !== undefined && v !== null) el.value = v;
    };

    setVal('cDate', workout.date || App.Storage.getTodayISO());
    const actSelect = document.getElementById('cActivity');
    if (actSelect && workout.activity) {
      const hasOption = Array.from(actSelect.options).some((o) => o.value === workout.activity);
      if (!hasOption) {
        const opt = document.createElement('option');
        opt.value = workout.activity;
        opt.textContent = workout.activity;
        actSelect.appendChild(opt);
      }
      actSelect.value = workout.activity;
    }

    setVal('cDuration', workout.durationMin || '');
    setVal('cDistance', workout.distanceMi || '');
    setVal('cPace', workout.pace || App.Parsers.formatPace(workout.durationMin, workout.distanceMi, workout.activity));
    setVal('cElevation', workout.elevationFt || '');
    setVal('cNotes', workout.notes || '');
    applyCardioSourceUI('Watch');
  }

  async function handleCardioFile(file) {
    try {
      const parsed = await App.Parsers.parseWatchFile(file);
      uiState.parsedWorkouts = parsed.workouts;
      uiState.parsedFormat = parsed.format;

      const hasRunSwim = parsed.workouts.some((w) => isRunOrSwim(w.activity));
      uiState.watchFilterType = hasRunSwim ? 'run_swim' : 'all';

      // Default period smartly: 2027 if 2027 rows exist, else Last 30 Days if any exist, else All
      const matchingType = parsed.workouts.filter((w) => (hasRunSwim ? isRunOrSwim(w.activity) : true));
      const has2027 = matchingType.some((w) => (w.date || '').startsWith('2027-'));
      const today = new Date();
      const cutoff30 = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 30);
      const cutoff30ISO = `${cutoff30.getFullYear()}-${String(cutoff30.getMonth() + 1).padStart(2, '0')}-${String(cutoff30.getDate()).padStart(2, '0')}`;
      const has30d = matchingType.some((w) => (w.date || '') >= cutoff30ISO);

      uiState.watchFilterPeriod = has2027 ? '2027' : has30d ? '30d' : 'all';

      refreshWatchPickerUI(true);
      App.UI.showToast(`Loaded ${parsed.format} (${parsed.workouts.length} workout${parsed.workouts.length === 1 ? '' : 's'})`);
    } catch (err) {
      App.UI.showToast(err.message || 'Could not parse watch file', 'error');
    }
  }

  function renderCardioRecent(cardio, settings) {
    const list = document.getElementById('cardioRecentList');
    if (!list) return;
    const recent = sortNewestFirst(cardio).slice(0, 3);
    if (!recent.length) {
      list.innerHTML = '<div class="field-hint">No cardio sessions logged yet.</div>';
      return;
    }

    list.innerHTML = recent
      .map(
        (c) => `
        <div class="entry-item">
          <div class="entry-main">
            <div class="entry-title">${escapeHtml(c.activity)}${c.distanceMi ? ' — ' + c.distanceMi + ' mi' : ''} (${c.durationMin} min)</div>
            <div class="entry-meta">${escapeHtml(c.date)} • ${escapeHtml(App.Storage.formatPersonLabel(c.person, settings))}${c.pace ? ' • ' + escapeHtml(c.pace) : ''}${c.notes ? ' • ' + escapeHtml(c.notes) : ''}</div>
          </div>
          <span class="badge ${c.source === 'Watch' ? 'badge-race' : ''}">${c.source === 'Watch' ? '⌚ Watch' : 'Manual'}</span>
        </div>
      `
      )
      .join('');
  }

  function bindCardioEvents() {
    const dropzone = document.getElementById('cardioDropzone');
    const fileInput = document.getElementById('cardioFileInput');

    dropzone?.addEventListener('click', () => fileInput?.click());
    dropzone?.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        fileInput?.click();
      }
    });

    dropzone?.addEventListener('dragover', (e) => {
      e.preventDefault();
      dropzone.classList.add('is-dragover');
    });
    dropzone?.addEventListener('dragleave', () => dropzone.classList.remove('is-dragover'));
    dropzone?.addEventListener('drop', (e) => {
      e.preventDefault();
      dropzone.classList.remove('is-dragover');
      const file = e.dataTransfer?.files?.[0];
      if (file) handleCardioFile(file);
    });

    fileInput?.addEventListener('change', () => {
      const file = fileInput.files?.[0];
      if (file) handleCardioFile(file);
      fileInput.value = '';
    });

    document.querySelectorAll('[data-watch-type]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.watchFilterType = btn.getAttribute('data-watch-type');
        refreshWatchPickerUI(true);
      });
    });

    document.getElementById('watchPeriodSelect')?.addEventListener('change', (e) => {
      uiState.watchFilterPeriod = e.target.value;
      refreshWatchPickerUI(true);
    });

    document.getElementById('watchRowPicker')?.addEventListener('change', (e) => {
      const idx = Number(e.target.value);
      const filtered = getFilteredWatchWorkouts();
      if (!isNaN(idx) && filtered[idx]) {
        fillCardioFormFromWorkout(filtered[idx]);
      }
    });

    document.getElementById('watchBatchImportBtn')?.addEventListener('click', async () => {
      const filtered = getFilteredWatchWorkouts();
      const unlogged = filtered
        .filter((w) => !isWorkoutAlreadyLogged(w, uiState.cardioPerson))
        .slice(0, 50);

      if (!unlogged.length) {
        App.UI.showToast('All matching workouts are already logged!');
        return;
      }

      const btn = document.getElementById('watchBatchImportBtn');
      if (btn) btn.disabled = true;

      let imported = 0;
      try {
        for (let i = 0; i < unlogged.length; i++) {
          const w = unlogged[i];
          if (btn) btn.textContent = `Importing ${i + 1} / ${unlogged.length}...`;
          const entry = {
            date: w.date,
            person: uiState.cardioPerson,
            activity: w.activity,
            durationMin: w.durationMin,
            distanceMi: w.distanceMi,
            pace: w.pace,
            elevationFt: Number(w.elevationFt) || 0,
            source: 'Watch',
            notes: w.notes,
          };
          const res = await App.API.appendEntry('Cardio', entry, App.State.settings);
          App.State.data = res.data;
          imported += 1;
        }
        App.UI.showToast(`Imported ${imported} watch workouts!`);
        App.UI.renderAll();
      } catch (err) {
        App.UI.showToast(
          imported > 0
            ? `Imported ${imported} before error: ${err.message}`
            : err.message || 'Batch import failed',
          'error'
        );
      } finally {
        refreshWatchPickerUI(false);
      }
    });

    document.getElementById('clearWatchImportBtn')?.addEventListener('click', () => {
      uiState.parsedWorkouts = [];
      document.getElementById('watchImportSummary')?.classList.add('hidden');
      applyCardioSourceUI('Manual');
    });

    document.querySelectorAll('[data-c-person]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.cardioPerson = btn.getAttribute('data-c-person');
        document.querySelectorAll('[data-c-person]').forEach((b) => b.classList.toggle('is-active', b === btn));
        if (uiState.parsedWorkouts.length) refreshWatchPickerUI(false);
      });
    });

    document.querySelectorAll('[data-c-source]').forEach((btn) => {
      btn.addEventListener('click', () => applyCardioSourceUI(btn.getAttribute('data-c-source')));
    });

    const recalcPace = () => {
      const dur = Number(document.getElementById('cDuration')?.value);
      const dist = Number(document.getElementById('cDistance')?.value);
      const act = document.getElementById('cActivity')?.value || 'Run';
      const paceEl = document.getElementById('cPace');
      if (paceEl && dur > 0 && dist > 0) {
        paceEl.value = App.Parsers.formatPace(dur, dist, act);
      }
    };
    document.getElementById('cDuration')?.addEventListener('input', recalcPace);
    document.getElementById('cDistance')?.addEventListener('input', recalcPace);
    document.getElementById('cActivity')?.addEventListener('change', recalcPace);

    document.getElementById('cardioForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const date = document.getElementById('cDate')?.value || App.Storage.getTodayISO();
      const activity = document.getElementById('cActivity')?.value || 'Run';
      const durationMin = Number(document.getElementById('cDuration')?.value);
      const distanceMi = Number(document.getElementById('cDistance')?.value) || 0;
      const pace =
        (document.getElementById('cPace')?.value || '').trim() ||
        App.Parsers.formatPace(durationMin, distanceMi, activity);
      const elevationFt = Math.max(0, Number(document.getElementById('cElevation')?.value) || 0);
      const notes = (document.getElementById('cNotes')?.value || '').trim();

      if (!durationMin || durationMin <= 0) {
        App.UI.showToast('Please enter a valid duration in minutes.', 'error');
        return;
      }

      const entry = {
        date,
        person: uiState.cardioPerson,
        activity,
        durationMin,
        distanceMi,
        pace,
        elevationFt,
        source: uiState.cardioSource,
        notes,
      };

      const btn = document.getElementById('cSubmitBtn');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Saving...';
      }

      try {
        const res = await App.API.appendEntry('Cardio', entry, App.State.settings);
        App.State.data = res.data;
        uiState.cardioSource = 'Manual';
        uiState.parsedWorkouts = [];
        App.UI.showToast(`Logged ${activity}: ${distanceMi ? distanceMi + ' mi • ' : ''}${durationMin} min`);
        App.UI.renderAll();
      } catch (err) {
        App.UI.showToast(err.message || 'Could not log cardio session', 'error');
      } finally {
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Log Cardio Session';
        }
      }
    });
  }

  /* ==========================================================================
     3. SUPPLEMENTAL / SHARED (1-TAP) TAB
     ========================================================================== */

  function updateSuppButtonLabel(settings) {
    const btn = document.getElementById('sSubmitBtn');
    if (!btn) return;
    const customAct = (document.getElementById('sCustomActivity')?.value || '').trim();
    const activity = uiState.suppActivity === 'Other' ? customAct || 'Activity' : uiState.suppActivity;
    const dur = Number(document.getElementById('sCustomDuration')?.value) || uiState.suppDuration;
    const who = App.Storage.formatPersonLabel(uiState.suppPerson, settings);
    btn.textContent = `Log ${dur}m ${activity} (${who})`;
  }

  function renderSupplementalTab(data, settings) {
    const root = document.getElementById('supplementalTabRoot');
    if (!root) return;

    const meLabel = App.Storage.formatPersonLabel('Me', settings);
    const herLabel = App.Storage.formatPersonLabel('Her', settings);
    const activities = App.Config.SUPPLEMENTAL_ACTIVITIES.concat(['Other']);
    const durations = App.Config.SUPPLEMENTAL_DURATIONS;

    root.innerHTML = `
      <form id="supplementalForm" class="form-grid" novalidate>
        <div class="field">
          <span class="field-label">Who moved?</span>
          <div class="segmented" role="group" aria-label="Person">
            <button type="button" class="segmented-btn ${uiState.suppPerson === 'Me' ? 'is-active' : ''}" data-s-person="Me">${escapeHtml(meLabel)}</button>
            <button type="button" class="segmented-btn ${uiState.suppPerson === 'Her' ? 'is-active' : ''}" data-s-person="Her">${escapeHtml(herLabel)}</button>
            <button type="button" class="segmented-btn ${uiState.suppPerson === 'Both' ? 'is-active' : ''}" data-s-person="Both">Both 💛</button>
          </div>
        </div>

        <div class="field">
          <span class="field-label">Activity (1-Tap)</span>
          <div class="chip-grid" role="group" aria-label="Activity">
            ${activities
              .map(
                (act) =>
                  `<button type="button" class="chip ${uiState.suppActivity === act ? 'is-selected' : ''}" data-s-activity="${escapeHtml(act)}">${escapeHtml(act)}</button>`
              )
              .join('')}
          </div>
          <input
            type="text"
            id="sCustomActivity"
            class="input ${uiState.suppActivity === 'Other' ? '' : 'hidden'}"
            placeholder="Enter custom activity (e.g. Pickleball, Dance)..."
            style="margin-top:6px;"
          />
        </div>

        <div class="field">
          <span class="field-label">Duration</span>
          <div class="duration-grid" role="group" aria-label="Preset durations">
            ${durations
              .map(
                (m) =>
                  `<button type="button" class="duration-btn ${uiState.suppDuration === m ? 'is-selected' : ''}" data-s-duration="${m}">${m}m</button>`
              )
              .join('')}
          </div>
        </div>

        <div class="form-row-2">
          <label class="field">
            <span class="field-label">Custom Minutes (optional)</span>
            <input type="number" id="sCustomDuration" class="input" inputmode="numeric" min="1" max="360" placeholder="Or type mins" />
          </label>
          <label class="field">
            <span class="field-label">Date</span>
            <input type="date" id="sDate" class="input" value="${App.Storage.getTodayISO()}" required />
          </label>
        </div>

        <label class="field">
          <span class="field-label">Notes (optional)</span>
          <input type="text" id="sNotes" class="input" placeholder="Coffee walk, YouTube yoga flow..." />
        </label>

        <button type="submit" id="sSubmitBtn" class="btn btn-primary btn-block"></button>
      </form>

      <div class="recent-block">
        <div class="recent-header">Recent Supplemental / Shared</div>
        <div id="supplementalRecentList" class="entry-list"></div>
      </div>
    `;

    bindSupplementalEvents(settings);
    updateSuppButtonLabel(settings);
    renderSupplementalRecent(data.supplemental, settings);
  }

  function renderSupplementalRecent(supplemental, settings) {
    const list = document.getElementById('supplementalRecentList');
    if (!list) return;
    const recent = sortNewestFirst(supplemental).slice(0, 3);
    if (!recent.length) {
      list.innerHTML = '<div class="field-hint">No supplemental sessions logged yet.</div>';
      return;
    }

    list.innerHTML = recent
      .map(
        (s) => `
        <div class="entry-item">
          <div class="entry-main">
            <div class="entry-title">${escapeHtml(s.activity)} — ${s.durationMin} min</div>
            <div class="entry-meta">${escapeHtml(s.date)}${s.notes ? ' • ' + escapeHtml(s.notes) : ''}</div>
          </div>
          <span class="badge badge-accent">${escapeHtml(App.Storage.formatPersonLabel(s.person, settings))}</span>
        </div>
      `
      )
      .join('');
  }

  function bindSupplementalEvents(settings) {
    document.querySelectorAll('[data-s-person]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.suppPerson = btn.getAttribute('data-s-person');
        document.querySelectorAll('[data-s-person]').forEach((b) => b.classList.toggle('is-active', b === btn));
        updateSuppButtonLabel(settings);
      });
    });

    document.querySelectorAll('[data-s-activity]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.suppActivity = btn.getAttribute('data-s-activity');
        document.querySelectorAll('[data-s-activity]').forEach((b) => b.classList.toggle('is-selected', b === btn));
        document.getElementById('sCustomActivity')?.classList.toggle('hidden', uiState.suppActivity !== 'Other');
        updateSuppButtonLabel(settings);
      });
    });

    document.querySelectorAll('[data-s-duration]').forEach((btn) => {
      btn.addEventListener('click', () => {
        uiState.suppDuration = Number(btn.getAttribute('data-s-duration'));
        const customInput = document.getElementById('sCustomDuration');
        if (customInput) customInput.value = '';
        document.querySelectorAll('[data-s-duration]').forEach((b) => b.classList.toggle('is-selected', b === btn));
        updateSuppButtonLabel(settings);
      });
    });

    document.getElementById('sCustomActivity')?.addEventListener('input', () => updateSuppButtonLabel(settings));
    document.getElementById('sCustomDuration')?.addEventListener('input', (e) => {
      const val = Number(e.target.value);
      if (val > 0) {
        document.querySelectorAll('[data-s-duration]').forEach((b) => b.classList.remove('is-selected'));
      }
      updateSuppButtonLabel(settings);
    });

    document.getElementById('supplementalForm')?.addEventListener('submit', async (e) => {
      e.preventDefault();
      const date = document.getElementById('sDate')?.value || App.Storage.getTodayISO();
      const customAct = (document.getElementById('sCustomActivity')?.value || '').trim();
      const activity = uiState.suppActivity === 'Other' ? customAct : uiState.suppActivity;
      const customDur = Number(document.getElementById('sCustomDuration')?.value);
      const durationMin = customDur > 0 ? customDur : uiState.suppDuration;
      const notes = (document.getElementById('sNotes')?.value || '').trim();

      if (!activity) {
        App.UI.showToast('Please enter a custom activity name.', 'error');
        return;
      }
      if (!durationMin || durationMin <= 0) {
        App.UI.showToast('Please select a duration.', 'error');
        return;
      }

      const entry = {
        date,
        person: uiState.suppPerson,
        activity,
        durationMin,
        notes,
      };

      const btn = document.getElementById('sSubmitBtn');
      if (btn) {
        btn.disabled = true;
        btn.textContent = 'Saving...';
      }

      try {
        const res = await App.API.appendEntry('Supplemental', entry, App.State.settings);
        App.State.data = res.data;
        App.UI.showToast(`Logged ${durationMin}m ${activity} (${App.Storage.formatPersonLabel(uiState.suppPerson, settings)})`);
        App.UI.renderAll();
      } catch (err) {
        App.UI.showToast(err.message || 'Could not log activity', 'error');
      } finally {
        if (btn) btn.disabled = false;
        updateSuppButtonLabel(settings);
      }
    });
  }

  function render(data, settings) {
    renderWeightsTab(data, settings);
    renderCardioTab(data, settings);
    renderSupplementalTab(data, settings);
  }

  App.Logging = {
    render,
  };
})(window);
