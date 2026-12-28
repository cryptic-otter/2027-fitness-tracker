/**
 * Main application bootstrap, 4-tab navigation (Home, Running, Swimming, Lifting),
 * state management, and toasts.
 */
(function (global) {
  'use strict';

  const App = (global.FitnessApp = global.FitnessApp || {});

  const VIEWS = ['home', 'overall', 'running', 'swimming', 'lifting'];

  const state = {
    view: 'running',
    logTab: 'weights',
    settings: null,
    data: { weights: [], cardio: [], supplemental: [] },
    isSyncing: false,
  };

  function showToast(message, type) {
    const container = document.getElementById('toastContainer');
    if (!container) return;
    const toast = document.createElement('div');
    toast.className = 'toast' + (type === 'error' ? ' is-error' : '');
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 0.2s ease';
      setTimeout(() => toast.remove(), 220);
    }, 3000);
  }

  function applyTheme(theme) {
    const root = document.documentElement;
    if (theme === 'dark' || theme === 'light') {
      root.setAttribute('data-theme', theme);
    } else {
      root.removeAttribute('data-theme');
    }
  }

  function updateStatusUI() {
    const pill = document.getElementById('syncStatusPill');
    const text = document.getElementById('syncStatusText');
    const banner = document.getElementById('demoBanner');
    const isDemo = state.settings.demoMode;

    if (pill && text) {
      pill.classList.toggle('is-demo', isDemo);
      pill.classList.toggle('is-live', !isDemo && Boolean(state.settings.appsScriptUrl));
      if (isDemo) {
        text.textContent = 'Demo Mode';
      } else if (state.settings.appsScriptUrl) {
        text.textContent = 'Live Sheet';
      } else {
        text.textContent = 'Not Connected';
      }
    }

    if (banner) {
      banner.classList.toggle('hidden', !isDemo);
    }

    const wCount = document.getElementById('demoWeightsCount');
    const cCount = document.getElementById('demoCardioCount');
    const sCount = document.getElementById('demoSupplementalCount');
    if (wCount) wCount.textContent = `${state.data.weights.length} logged`;
    if (cCount) cCount.textContent = `${state.data.cardio.length} logged`;
    if (sCount) sCount.textContent = `${state.data.supplemental.length} logged`;
  }

  function setView(viewName) {
    const target = VIEWS.includes(viewName) ? viewName : 'running';
    state.view = target;

    VIEWS.forEach((v) => {
      document.getElementById(`view-${v}`)?.classList.toggle('hidden', v !== target);
    });

    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.classList.toggle('is-active', btn.getAttribute('data-view') === target);
    });

    if (App.Dashboard && typeof App.Dashboard.renderView === 'function') {
      App.Dashboard.renderView(target, state.data, state.settings);
    }
  }

  function setLogTab(tabName) {
    state.logTab = tabName;
    ['weights', 'cardio', 'supplemental'].forEach((name) => {
      document.getElementById(`log-panel-${name}`)?.classList.toggle('hidden', name !== tabName);
    });
    document.querySelectorAll('[data-log-tab]').forEach((btn) => {
      const active = btn.getAttribute('data-log-tab') === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', String(active));
    });
  }

  function openSettings() {
    const modal = document.getElementById('settingsModal');
    if (!modal) return;
    if (App.SettingsUI && typeof App.SettingsUI.render === 'function') {
      App.SettingsUI.render();
    }
    modal.classList.remove('hidden');
  }

  function closeSettings() {
    document.getElementById('settingsModal')?.classList.add('hidden');
  }

  async function refreshData(silent) {
    if (state.isSyncing) return;
    state.isSyncing = true;
    const refreshBtn = document.getElementById('refreshBtn');
    refreshBtn?.classList.add('is-spinning');

    try {
      if (App.API && typeof App.API.fetchAllData === 'function') {
        state.data = await App.API.fetchAllData(state.settings);
      } else {
        state.data = App.Storage.getDemoData();
      }
      renderAll();
      if (!silent) {
        showToast(state.settings.demoMode ? 'Demo data refreshed' : 'Synced with Google Sheet');
      }
    } catch (err) {
      showToast(err.message || 'Could not sync data', 'error');
    } finally {
      state.isSyncing = false;
      refreshBtn?.classList.remove('is-spinning');
    }
  }

  function renderAll() {
    updateStatusUI();
    if (App.Logging && typeof App.Logging.render === 'function') {
      App.Logging.render(state.data, state.settings);
    }
    if (App.Dashboard && typeof App.Dashboard.renderView === 'function') {
      App.Dashboard.renderView(state.view, state.data, state.settings);
    }
  }

  function bindGlobalEvents() {
    document.querySelectorAll('[data-view]').forEach((btn) => {
      btn.addEventListener('click', () => setView(btn.getAttribute('data-view')));
    });

    document.querySelectorAll('[data-log-tab]').forEach((btn) => {
      btn.addEventListener('click', () => setLogTab(btn.getAttribute('data-log-tab')));
    });

    document.getElementById('openSettingsBtn')?.addEventListener('click', openSettings);
    document.getElementById('bannerSettingsBtn')?.addEventListener('click', openSettings);
    document.getElementById('closeSettingsBtn')?.addEventListener('click', closeSettings);

    document.getElementById('settingsModal')?.addEventListener('click', (e) => {
      if (e.target.id === 'settingsModal') closeSettings();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') closeSettings();
    });

    document.getElementById('refreshBtn')?.addEventListener('click', () => refreshData(false));
  }

  function init() {
    state.settings = App.Storage.getSettings();
    applyTheme(state.settings.theme);
    bindGlobalEvents();
    refreshData(true);
  }

  App.State = state;
  App.UI = {
    showToast,
    applyTheme,
    setView,
    setLogTab,
    openSettings,
    closeSettings,
    refreshData,
    renderAll,
  };

  document.addEventListener('DOMContentLoaded', init);
})(window);
