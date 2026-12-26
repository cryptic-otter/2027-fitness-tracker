/**
 * 2027 Fitness & Movement Tracker — Google Apps Script Backend
 *
 * Setup:
 * 1. Create a Google Sheet and open Extensions -> Apps Script.
 * 2. Paste this file into Code.gs and save.
 * 3. Select `setupSheet` in the function dropdown and click Run once to create all 3 tabs.
 * 4. Click Deploy -> New deployment -> Web app:
 *      - Execute as: Me
 *      - Who has access: Anyone
 * 5. Copy the Web App URL into the tracker's Settings modal.
 *
 * Optional Security:
 * - In Apps Script Project Settings -> Script Properties, add key `SYNC_PASSCODE`
 *   with your chosen shared passcode, then enter the same passcode in the app's Settings.
 */

const TAB_CONFIG = {
  Weights: {
    headers: ['Date', 'Person', 'Exercise', 'Weight', 'Sets', 'Reps', 'Notes'],
  },
  Cardio: {
    headers: ['Date', 'Person', 'Activity', 'Duration_Min', 'Distance_Mi', 'Pace', 'Source', 'Notes', 'Elevation_Ft'],
  },
  Supplemental: {
    headers: ['Date', 'Person', 'Activity', 'Duration_Min', 'Notes'],
  },
};

/**
 * One-click initializer: creates Weights, Cardio, and Supplemental tabs
 * with properly styled header rows if they do not already exist.
 */
function setupSheet() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();

  Object.keys(TAB_CONFIG).forEach(function (tabName) {
    const headers = TAB_CONFIG[tabName].headers;
    let sheet = ss.getSheetByName(tabName);
    if (!sheet) {
      sheet = ss.insertSheet(tabName);
    }

    const firstRow = sheet.getRange(1, 1, 1, headers.length).getValues()[0];
    const hasHeaders = firstRow.some(function (cell) {
      return String(cell).trim() !== '';
    });

    if (!hasHeaders) {
      const headerRange = sheet.getRange(1, 1, 1, headers.length);
      headerRange.setValues([headers]);
      headerRange.setFontWeight('bold');
      headerRange.setBackground('#0f172a');
      headerRange.setFontColor('#f8fafc');
      sheet.setFrozenRows(1);
    }

    sheet.autoResizeColumns(1, headers.length);
  });

  // Remove default empty "Sheet1" if unused
  const defaultSheet = ss.getSheetByName('Sheet1');
  if (defaultSheet && defaultSheet.getLastRow() === 0 && ss.getSheets().length > 1) {
    ss.deleteSheet(defaultSheet);
  }
}

/**
 * Handles GET requests:
 * - ?action=ping -> verifies connectivity and returns tab row counts
 * - default      -> returns all rows from Weights, Cardio, and Supplemental as JSON
 */
function doGet(e) {
  try {
    const params = (e && e.parameter) || {};
    if (!verifyPasscode_(params.passcode)) {
      return jsonResponse_({ ok: false, error: 'Unauthorized: invalid sync passcode.' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    const tz = ss.getSpreadsheetTimeZone();

    const weights = readTabRows_(ss, 'Weights', tz, mapWeightsRow_);
    const cardio = readTabRows_(ss, 'Cardio', tz, mapCardioRow_);
    const supplemental = readTabRows_(ss, 'Supplemental', tz, mapSupplementalRow_);

    if (params.action === 'ping') {
      return jsonResponse_({
        ok: true,
        status: 'connected',
        spreadsheetName: ss.getName(),
        counts: {
          weights: weights.length,
          cardio: cardio.length,
          supplemental: supplemental.length,
        },
        timestamp: new Date().toISOString(),
      });
    }

    return jsonResponse_({
      ok: true,
      data: {
        weights: weights,
        cardio: cardio,
        supplemental: supplemental,
      },
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  }
}

/**
 * Handles POST requests:
 * Expects JSON body sent with Content-Type: text/plain;charset=utf-8
 * Shape: { tab: "Weights"|"Cardio"|"Supplemental", entry: {...}, passcode?: "..." }
 */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);

    if (!e || !e.postData || !e.postData.contents) {
      return jsonResponse_({ ok: false, error: 'Missing POST request body.' });
    }

    const payload = JSON.parse(e.postData.contents);
    if (!verifyPasscode_(payload.passcode)) {
      return jsonResponse_({ ok: false, error: 'Unauthorized: invalid sync passcode.' });
    }

    const tab = payload.tab;
    const entry = payload.entry;

    if (!TAB_CONFIG[tab]) {
      return jsonResponse_({ ok: false, error: 'Invalid tab: ' + tab });
    }
    if (!entry || typeof entry !== 'object') {
      return jsonResponse_({ ok: false, error: 'Missing entry object.' });
    }

    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sheet = ss.getSheetByName(tab);
    if (!sheet) {
      setupSheet();
      sheet = ss.getSheetByName(tab);
    }

    const row = buildRowForTab_(tab, entry);
    const nextRow = sheet.getLastRow() + 1;
    const range = sheet.getRange(nextRow, 1, 1, row.length);

    // Force text format on Date (col 1) and Cardio Pace (col 6) so Sheets preserves exact formatting
    sheet.getRange(nextRow, 1).setNumberFormat('@');
    if (tab === 'Cardio') {
      sheet.getRange(nextRow, 6).setNumberFormat('@');
    }

    range.setValues([row]);
    SpreadsheetApp.flush();

    return jsonResponse_({
      ok: true,
      tab: tab,
      rowNumber: nextRow,
      entry: entry,
      savedAt: new Date().toISOString(),
    });
  } catch (err) {
    return jsonResponse_({
      ok: false,
      error: err && err.message ? err.message : String(err),
    });
  } finally {
    try {
      lock.releaseLock();
    } catch (_) {
      // Lock was not acquired
    }
  }
}

/* ==========================================================================
   Internal Helpers
   ========================================================================== */

function verifyPasscode_(provided) {
  const expected = PropertiesService.getScriptProperties().getProperty('SYNC_PASSCODE');
  if (!expected || String(expected).trim() === '') {
    return true;
  }
  return String(provided || '').trim() === String(expected).trim();
}

function readTabRows_(ss, tabName, tz, mapper) {
  const sheet = ss.getSheetByName(tabName);
  if (!sheet) return [];

  const lastRow = sheet.getLastRow();
  if (lastRow < 2) return [];

  const numCols = TAB_CONFIG[tabName].headers.length;
  const values = sheet.getRange(2, 1, lastRow - 1, numCols).getValues();
  const rows = [];

  for (let i = 0; i < values.length; i++) {
    const r = values[i];
    const hasContent = r.some(function (cell) {
      return cell !== '' && cell !== null && cell !== undefined;
    });
    if (!hasContent) continue;
    rows.push(mapper(r, tz));
  }

  return rows;
}

function formatDateCell_(val, tz) {
  if (!val) return '';
  if (Object.prototype.toString.call(val) === '[object Date]' && !isNaN(val.getTime())) {
    return Utilities.formatDate(val, tz || 'UTC', 'yyyy-MM-dd');
  }
  const str = String(val).trim();
  const isoMatch = str.match(/^(\d{4}-\d{2}-\d{2})/);
  return isoMatch ? isoMatch[1] : str;
}

function toNum_(val) {
  const n = Number(val);
  return isNaN(n) ? 0 : n;
}

function mapWeightsRow_(r, tz) {
  return {
    date: formatDateCell_(r[0], tz),
    person: String(r[1] || 'Me').trim(),
    exercise: String(r[2] || '').trim(),
    weight: toNum_(r[3]),
    sets: toNum_(r[4]),
    reps: toNum_(r[5]),
    notes: String(r[6] || '').trim(),
  };
}

function mapCardioRow_(r, tz) {
  return {
    date: formatDateCell_(r[0], tz),
    person: String(r[1] || 'Me').trim(),
    activity: String(r[2] || 'Run').trim(),
    durationMin: toNum_(r[3]),
    distanceMi: toNum_(r[4]),
    pace: String(r[5] || '').trim(),
    source: String(r[6] || 'Manual').trim(),
    notes: String(r[7] || '').trim(),
    elevationFt: toNum_(r[8]),
  };
}

function mapSupplementalRow_(r, tz) {
  return {
    date: formatDateCell_(r[0], tz),
    person: String(r[1] || 'Both').trim(),
    activity: String(r[2] || 'Walk').trim(),
    durationMin: toNum_(r[3]),
    notes: String(r[4] || '').trim(),
  };
}

function buildRowForTab_(tab, entry) {
  if (tab === 'Weights') {
    return [
      String(entry.date || '').trim(),
      String(entry.person || 'Me').trim(),
      String(entry.exercise || '').trim(),
      toNum_(entry.weight),
      toNum_(entry.sets),
      toNum_(entry.reps),
      String(entry.notes || '').trim(),
    ];
  }

  if (tab === 'Cardio') {
    return [
      String(entry.date || '').trim(),
      String(entry.person || 'Me').trim(),
      String(entry.activity || 'Run').trim(),
      toNum_(entry.durationMin),
      toNum_(entry.distanceMi),
      String(entry.pace || '').trim(),
      String(entry.source || 'Manual').trim(),
      String(entry.notes || '').trim(),
      toNum_(entry.elevationFt),
    ];
  }

  // Supplemental
  return [
    String(entry.date || '').trim(),
    String(entry.person || 'Both').trim(),
    String(entry.activity || 'Walk').trim(),
    toNum_(entry.durationMin),
    String(entry.notes || '').trim(),
  ];
}

function jsonResponse_(obj) {
  return ContentService
    .createTextOutput(JSON.stringify(obj))
    .setMimeType(ContentService.MimeType.JSON);
}
