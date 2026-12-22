/**
 * Settings Modal UI: Apps Script Web App URL, Connection Test, Demo Mode,
 * Device Defaults, Theme, and Editable 2027 Race Dates.
 */
(function (global) {
  'use strict';

  const App = (global.FitnessApp = global.FitnessApp || {});

  function escapeHtml(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function render() {
    const body = document.getElementById('settingsModalBody');
    if (!body) return;

    const s = App.Storage.getSettings();
    const race1 = (s.races && s.races[0]) || App.Config.DEFAULT_SETTINGS.races[0];
    const race2 = (s.races && s.races[1]) || App.Config.DEFAULT_SETTINGS.races[1];

    body.innerHTML = `
      <form id="settingsForm" class="form-grid" novalidate>
        <!-- Mode Toggle -->
        <div class="toggle-row">
          <div>
            <div style="font-weight:700;font-size:0.94rem;">Demo Mode</div>
            <div class="field-hint">Use sample 2027 data locally before connecting Google Sheets.</div>
          </div>
          <label class="switch" aria-label="Toggle Demo Mode">
            <input type="checkbox" id="cfgDemoMode" ${s.demoMode ? 'checked' : ''} />
            <span class="slider"></span>
          </label>
        </div>

        <!-- Google Sheets Connection -->
        <div class="settings-section">
          <h3 class="settings-section-title">Google Sheets Backend</h3>
          <div class="form-grid">
            <label class="field">
              <span class="field-label">Apps Script Web App URL</span>
              <input
                type="url"
                id="cfgAppsScriptUrl"
                class="input"
                placeholder="https://script.google.com/macros/s/.../exec"
                value="${escapeHtml(s.appsScriptUrl)}"
                autocomplete="off"
              />
              <span class="field-hint">Stored only in this browser's localStorage. See SETUP.md for 5-min deploy steps.</span>
            </label>

            <label class="field">
              <span class="field-label">Optional Sync Passcode</span>
              <input
                type="password"
                id="cfgSyncPasscode"
                class="input"
                placeholder="Leave blank unless SYNC_PASSCODE is set in Apps Script"
                value="${escapeHtml(s.syncPasscode)}"
                autocomplete="off"
              />
            </label>

            <div class="settings-action-row">
              <button type="button" id="testConnectionBtn" class="btn btn-secondary">Test Connection</button>
              <button type="button" id="resetDemoBtn" class="btn btn-ghost">Reset Demo Data</button>
            </div>

            <div id="connectionTestResult" class="connection-result hidden" role="status"></div>
          </div>
        </div>

        <!-- Device & Partner Labels -->
        <div class="settings-section">
          <h3 class="settings-section-title">Device &amp; Display</h3>
          <div class="form-grid">
            <div class="form-row-2">
              <label class="field">
                <span class="field-label">Default Person (This Device)</span>
                <select id="cfgDefaultPerson" class="select">
                  <option value="Me" ${s.defaultPerson === 'Me' ? 'selected' : ''}>Me</option>
                  <option value="Her" ${s.defaultPerson === 'Her' ? 'selected' : ''}>Her</option>
                </select>
              </label>

              <label class="field">
                <span class="field-label">Appearance</span>
                <select id="cfgTheme" class="select">
                  <option value="system" ${s.theme === 'system' ? 'selected' : ''}>System Auto</option>
                  <option value="light" ${s.theme === 'light' ? 'selected' : ''}>Light</option>
                  <option value="dark" ${s.theme === 'dark' ? 'selected' : ''}>Dark</option>
                </select>
              </label>
            </div>

            <div class="form-row-2">
              <label class="field">
                <span class="field-label">Display Name for "Me"</span>
                <input type="text" id="cfgMeLabel" class="input" value="${escapeHtml(s.meLabel || 'Me')}" maxlength="20" />
              </label>
              <label class="field">
                <span class="field-label">Display Name for "Her"</span>
                <input type="text" id="cfgHerLabel" class="input" value="${escapeHtml(s.herLabel || 'Her')}" maxlength="20" />
              </label>
            </div>
          </div>
        </div>

        <!-- 2027 Goals & Race Dates -->
        <div class="settings-section">
          <h3 class="settings-section-title">2027 Goals &amp; Race Dates</h3>
          <div class="form-grid">
            <div class="form-row-2">
              <label class="field">
                <span class="field-label">Daily Movement Goal (min)</span>
                <input type="number" id="cfgDailyGoal" class="input" min="5" max="240" value="${Number(s.dailyGoalMinutes || 30)}" />
              </label>
              <label class="field">
                <span class="field-label">Weights Session Credit (min)</span>
                <input type="number" id="cfgGymCredit" class="input" min="0" max="180" value="${Number(s.gymDurationCredit ?? 45)}" />
              </label>
            </div>

            <div class="form-row-2">
              <label class="field">
                <span class="field-label">Race 1 Name</span>
                <input type="text" id="cfgRace1Name" class="input" value="${escapeHtml(race1.name)}" />
              </label>
              <label class="field">
                <span class="field-label">Race 1 Date</span>
                <input type="date" id="cfgRace1Date" class="input" value="${escapeHtml(race1.date)}" />
              </label>
            </div>

            <div class="form-row-2">
              <label class="field">
                <span class="field-label">Race 2 Name</span>
                <input type="text" id="cfgRace2Name" class="input" value="${escapeHtml(race2.name)}" />
              </label>
              <label class="field">
                <span class="field-label">Race 2 Date</span>
                <input type="date" id="cfgRace2Date" class="input" value="${escapeHtml(race2.date)}" />
              </label>
            </div>
          </div>
        </div>

        <button type="submit" class="btn btn-primary btn-block">Save Settings</button>
      </form>
    `;

    bindEvents();
  }

  function showTestResult(message, isError) {
    const box = document.getElementById('connectionTestResult');
    if (!box) return;
    box.textContent = message;
    box.classList.remove('hidden', 'is-ok', 'is-err');
    box.classList.add(isError ? 'is-err' : 'is-ok');
  }

  function bindEvents() {
    const testBtn = document.getElementById('testConnectionBtn');
    const resetDemoBtn = document.getElementById('resetDemoBtn');
    const form = document.getElementById('settingsForm');

    testBtn?.addEventListener('click', async () => {
      const url = document.getElementById('cfgAppsScriptUrl')?.value || '';
      const passcode = document.getElementById('cfgSyncPasscode')?.value || '';
      testBtn.disabled = true;
      testBtn.textContent = 'Testing...';
      try {
        const res = await App.API.testConnection(url, passcode);
        const c = res.counts || {};
        showTestResult(
          `Connected to "${res.spreadsheetName || 'Google Sheet'}" — Weights: ${c.weights ?? 0}, Cardio: ${c.cardio ?? 0}, Supplemental: ${c.supplemental ?? 0}.`,
          false
        );
      } catch (err) {
        showTestResult(err.message || 'Connection failed.', true);
      } finally {
        testBtn.disabled = false;
        testBtn.textContent = 'Test Connection';
      }
    });

    resetDemoBtn?.addEventListener('click', () => {
      App.Storage.resetDemoData();
      App.UI.showToast('Sample 2027 demo data restored');
      if (App.State.settings.demoMode) {
        App.UI.refreshData(true);
      }
    });

    form?.addEventListener('submit', (e) => {
      e.preventDefault();

      const current = App.Storage.getSettings();
      const race1Prev = (current.races && current.races[0]) || App.Config.DEFAULT_SETTINGS.races[0];
      const race2Prev = (current.races && current.races[1]) || App.Config.DEFAULT_SETTINGS.races[1];

      const demoMode = Boolean(document.getElementById('cfgDemoMode')?.checked);
      const appsScriptUrl = (document.getElementById('cfgAppsScriptUrl')?.value || '').trim();
      const syncPasscode = (document.getElementById('cfgSyncPasscode')?.value || '').trim();

      if (!demoMode && !appsScriptUrl) {
        showTestResult('Paste your Apps Script Web App URL before disabling Demo Mode.', true);
        return;
      }

      const updated = App.Storage.saveSettings({
        demoMode,
        appsScriptUrl,
        syncPasscode,
        defaultPerson: document.getElementById('cfgDefaultPerson')?.value || 'Me',
        theme: document.getElementById('cfgTheme')?.value || 'system',
        meLabel: (document.getElementById('cfgMeLabel')?.value || 'Me').trim() || 'Me',
        herLabel: (document.getElementById('cfgHerLabel')?.value || 'Her').trim() || 'Her',
        dailyGoalMinutes: Math.max(5, Number(document.getElementById('cfgDailyGoal')?.value) || 30),
        gymDurationCredit: Math.max(0, Number(document.getElementById('cfgGymCredit')?.value) || 45),
        races: [
          Object.assign({}, race1Prev, {
            name: (document.getElementById('cfgRace1Name')?.value || race1Prev.name).trim(),
            date: document.getElementById('cfgRace1Date')?.value || race1Prev.date,
          }),
          Object.assign({}, race2Prev, {
            name: (document.getElementById('cfgRace2Name')?.value || race2Prev.name).trim(),
            date: document.getElementById('cfgRace2Date')?.value || race2Prev.date,
          }),
        ],
      });

      App.State.settings = updated;
      App.UI.applyTheme(updated.theme);
      App.UI.closeSettings();
      App.UI.showToast('Settings saved');
      App.UI.refreshData(true);
    });
  }

  App.SettingsUI = {
    render,
  };
})(window);
