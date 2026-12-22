/**
 * Data API layer: seamlessly switches between local Demo Mode and Google Apps Script Web App.
 * Sends POST requests with text/plain;charset=utf-8 to avoid Apps Script CORS preflight errors.
 */
(function (global) {
  'use strict';

  const App = (global.FitnessApp = global.FitnessApp || {});

  function normalizeDataset(raw) {
    const src = raw || {};
    return {
      weights: Array.isArray(src.weights) ? src.weights : [],
      cardio: Array.isArray(src.cardio) ? src.cardio : [],
      supplemental: Array.isArray(src.supplemental) ? src.supplemental : [],
    };
  }

  function buildGetUrl(baseUrl, params) {
    const url = new URL(baseUrl.trim());
    Object.keys(params || {}).forEach((key) => {
      const val = params[key];
      if (val !== undefined && val !== null && String(val).trim() !== '') {
        url.searchParams.set(key, String(val).trim());
      }
    });
    return url.toString();
  }

  function validateWebAppUrl(url) {
    const trimmed = String(url || '').trim();
    if (!trimmed) {
      throw new Error('Please enter your Google Apps Script Web App URL in Settings.');
    }
    let parsed;
    try {
      parsed = new URL(trimmed);
    } catch (_) {
      throw new Error('Web App URL is not a valid URL.');
    }
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      throw new Error('Web App URL must start with https://');
    }
    return trimmed;
  }

  async function fetchAllData(settings) {
    const cfg = settings || App.Storage.getSettings();

    if (cfg.demoMode) {
      return normalizeDataset(App.Storage.getDemoData());
    }

    if (!cfg.appsScriptUrl || !cfg.appsScriptUrl.trim()) {
      return normalizeDataset(App.Storage.getCachedData());
    }

    const url = buildGetUrl(validateWebAppUrl(cfg.appsScriptUrl), {
      passcode: cfg.syncPasscode || '',
    });

    const response = await fetch(url, {
      method: 'GET',
      redirect: 'follow',
    });

    if (!response.ok) {
      throw new Error(`Sheet sync failed (HTTP ${response.status}).`);
    }

    const json = await response.json();
    if (!json || json.ok === false) {
      throw new Error((json && json.error) || 'Apps Script returned an error.');
    }

    const normalized = normalizeDataset(json.data);
    App.Storage.saveCachedData(normalized);
    return normalized;
  }

  async function appendEntry(tab, entry, settings) {
    const cfg = settings || App.Storage.getSettings();
    const tabKey = String(tab || '').toLowerCase();

    if (!['weights', 'cardio', 'supplemental'].includes(tabKey)) {
      throw new Error(`Unknown sheet tab: ${tab}`);
    }

    if (cfg.demoMode) {
      const demo = normalizeDataset(App.Storage.getDemoData());
      demo[tabKey].push(entry);
      App.Storage.saveDemoData(demo);
      return { ok: true, mode: 'demo', tab, entry, data: demo };
    }

    const url = validateWebAppUrl(cfg.appsScriptUrl);
    const response = await fetch(url, {
      method: 'POST',
      redirect: 'follow',
      headers: {
        'Content-Type': 'text/plain;charset=utf-8',
      },
      body: JSON.stringify({
        tab,
        entry,
        passcode: cfg.syncPasscode || '',
      }),
    });

    if (!response.ok) {
      throw new Error(`Could not save to Google Sheet (HTTP ${response.status}).`);
    }

    const json = await response.json();
    if (!json || json.ok === false) {
      throw new Error((json && json.error) || 'Google Sheet rejected the entry.');
    }

    const cached = normalizeDataset(App.Storage.getCachedData());
    cached[tabKey].push(entry);
    App.Storage.saveCachedData(cached);

    return { ok: true, mode: 'live', tab, entry, data: cached };
  }

  async function testConnection(rawUrl, passcode) {
    const validUrl = validateWebAppUrl(rawUrl);
    const pingUrl = buildGetUrl(validUrl, {
      action: 'ping',
      passcode: passcode || '',
    });

    const response = await fetch(pingUrl, {
      method: 'GET',
      redirect: 'follow',
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: Verify the deployment URL ends in /exec and access is set to "Anyone".`);
    }

    const json = await response.json();
    if (!json || json.ok === false) {
      throw new Error((json && json.error) || 'Apps Script returned an unexpected response.');
    }

    return json;
  }

  App.API = {
    fetchAllData,
    appendEntry,
    testConnection,
  };
})(window);
