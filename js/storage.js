/**
 * Local storage persistence for settings, Demo Mode data, and offline cache.
 */
(function (global) {
  'use strict';

  const App = (global.FitnessApp = global.FitnessApp || {});
  const { STORAGE_KEYS, DEFAULT_SETTINGS } = App.Config;

  function clone(obj) {
    return JSON.parse(JSON.stringify(obj));
  }

  function safeParse(raw, fallback) {
    if (!raw) return fallback;
    try {
      return JSON.parse(raw);
    } catch (_) {
      return fallback;
    }
  }

  function getSettings() {
    const saved = safeParse(localStorage.getItem(STORAGE_KEYS.SETTINGS), {});
    const merged = Object.assign(clone(DEFAULT_SETTINGS), saved);
    if (!Array.isArray(merged.races) || merged.races.length < 2) {
      merged.races = clone(DEFAULT_SETTINGS.races);
    }
    return merged;
  }

  function saveSettings(partial) {
    const next = Object.assign(getSettings(), partial);
    localStorage.setItem(STORAGE_KEYS.SETTINGS, JSON.stringify(next));
    return next;
  }

  function getDemoData() {
    const saved = safeParse(localStorage.getItem(STORAGE_KEYS.DEMO_DATA), null);
    if (saved && Array.isArray(saved.weights) && Array.isArray(saved.cardio) && Array.isArray(saved.supplemental)) {
      return saved;
    }
    const fresh = App.DemoData.create();
    saveDemoData(fresh);
    return fresh;
  }

  function saveDemoData(data) {
    localStorage.setItem(STORAGE_KEYS.DEMO_DATA, JSON.stringify(data));
    return data;
  }

  function resetDemoData() {
    const fresh = App.DemoData.create();
    saveDemoData(fresh);
    return fresh;
  }

  function getCachedData() {
    return safeParse(localStorage.getItem(STORAGE_KEYS.CACHE_DATA), {
      weights: [],
      cardio: [],
      supplemental: [],
    });
  }

  function saveCachedData(data) {
    localStorage.setItem(STORAGE_KEYS.CACHE_DATA, JSON.stringify(data));
    return data;
  }

  function getTodayISO() {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, '0');
    const d = String(now.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function formatPersonLabel(person, settings) {
    const cfg = settings || getSettings();
    if (person === 'Me') return (cfg.meLabel || 'Me').trim() || 'Me';
    if (person === 'Her') return (cfg.herLabel || 'Her').trim() || 'Her';
    if (person === 'Both') return 'Both';
    return person;
  }

  App.Storage = {
    getSettings,
    saveSettings,
    getDemoData,
    saveDemoData,
    resetDemoData,
    getCachedData,
    saveCachedData,
    getTodayISO,
    formatPersonLabel,
  };
})(window);
