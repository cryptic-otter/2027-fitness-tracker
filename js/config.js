/**
 * Application configuration, defaults, and constants.
 * No personal secrets or Apps Script URLs belong here.
 */
(function (global) {
  'use strict';

  const App = (global.FitnessApp = global.FitnessApp || {});

  App.Config = {
    APP_NAME: '2027 Fitness & Movement Tracker',
    TARGET_YEAR: 2027,

    STORAGE_KEYS: {
      SETTINGS: 'fitness2027_settings_v1',
      DEMO_DATA: 'fitness2027_demo_data_v1',
      CACHE_DATA: 'fitness2027_cache_data_v1',
    },

    DEFAULT_SETTINGS: {
      appsScriptUrl: '',
      syncPasscode: '',
      demoMode: true,
      defaultPerson: 'Me',
      meLabel: 'Me',
      herLabel: 'Her',
      gymDurationCredit: 45,
      dailyGoalMinutes: 30,
      annualRunGoalMiles: 500,
      theme: 'system',
      races: [
        {
          id: 'philly',
          name: 'Philly Love Run',
          subtitle: 'Half Marathon • Philadelphia',
          date: '2027-03-28',
          distanceMi: 13.1,
        },
        {
          id: 'chicago',
          name: 'Chicago Half Marathon',
          subtitle: 'Half Marathon • Chicago',
          date: '2027-06-06',
          distanceMi: 13.1,
        },
      ],
    },

    CORE_EXERCISES: [
      'Squat',
      'Bench Press',
      'Deadlift',
      'Overhead Press',
      'Barbell Row',
      'Romanian Deadlift',
      'Pull-Ups',
      'Incline Dumbbell Press',
      'Hip Thrust',
      'Bulgarian Split Squat',
      'Lat Pulldown',
      'Leg Press',
    ],

    CARDIO_ACTIVITIES: [
      'Run',
      'Treadmill Run',
      'Trail Run',
      'Cycling',
      'Rowing',
      'StairMaster',
      'Swim',
      'Elliptical',
      'Other',
    ],

    SUPPLEMENTAL_ACTIVITIES: [
      'Walk',
      'Yoga',
      'At-Home Strength',
      'Stretching',
      'Mobility',
      'Core',
      'Pilates',
      'Hike',
    ],

    SUPPLEMENTAL_DURATIONS: [15, 30, 45, 60],

    SHEET_TABS: {
      WEIGHTS: 'Weights',
      CARDIO: 'Cardio',
      SUPPLEMENTAL: 'Supplemental',
    },
  };
})(window);
