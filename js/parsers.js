/**
 * Client-side Watch Workout File Parsers (GPX + Samsung Health / Health Connect / Generic CSV).
 * Runs 100% locally in the browser with zero external dependencies.
 */
(function (global) {
  'use strict';

  const App = (global.FitnessApp = global.FitnessApp || {});

  const EARTH_RADIUS_MILES = 3958.7613;

  // Common Samsung Health exercise_type numeric codes
  const SAMSUNG_EXERCISE_MAP = {
    1001: 'Walk',
    1002: 'Run',
    11007: 'Cycling',
    13001: 'Trail Run',
    14001: 'Swim',
    15001: 'Treadmill Run',
    15005: 'Elliptical',
    15006: 'Rowing',
    9002: 'StairMaster',
  };

  function toRadians(deg) {
    return (deg * Math.PI) / 180;
  }

  function haversineMiles(lat1, lon1, lat2, lon2) {
    const dLat = toRadians(lat2 - lat1);
    const dLon = toRadians(lon2 - lon1);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(toRadians(lat1)) * Math.cos(toRadians(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return EARTH_RADIUS_MILES * c;
  }

  function formatPace(durationMin, distanceMi) {
    const dur = Number(durationMin);
    const dist = Number(distanceMi);
    if (!dur || !dist || dur <= 0 || dist <= 0) return '';
    const paceMin = dur / dist;
    if (!isFinite(paceMin) || paceMin <= 0 || paceMin > 120) return '';
    let mins = Math.floor(paceMin);
    let secs = Math.round((paceMin - mins) * 60);
    if (secs === 60) {
      mins += 1;
      secs = 0;
    }
    return `${mins}:${String(secs).padStart(2, '0')} /mi`;
  }

  function formatDateLocal(dateObj) {
    if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) return '';
    const y = dateObj.getFullYear();
    const m = String(dateObj.getMonth() + 1).padStart(2, '0');
    const d = String(dateObj.getDate()).padStart(2, '0');
    return `${y}-${m}-${d}`;
  }

  function parseDateToISO(raw) {
    if (raw === null || raw === undefined) return '';
    const str = String(raw).trim();
    if (!str) return '';

    // Pure YYYY-MM-DD prefix (preserve exact date without timezone shift)
    const pureDate = str.match(/^(\d{4}-\d{2}-\d{2})$/);
    if (pureDate) return pureDate[1];

    // Numeric epoch timestamp (seconds or milliseconds)
    if (/^\d{10,13}$/.test(str)) {
      const ms = str.length === 10 ? Number(str) * 1000 : Number(str);
      return formatDateLocal(new Date(ms));
    }

    // YYYY-MM-DD HH:MM:SS (Samsung Health style — extract date cleanly if no TZ)
    const ymdSpace = str.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/);
    if (ymdSpace && !/[zZ]|[+-]\d{2}:?\d{2}$/.test(str)) {
      return ymdSpace[1];
    }

    const parsed = new Date(str);
    if (!isNaN(parsed.getTime())) {
      return formatDateLocal(parsed);
    }

    const fallback = str.match(/(\d{4})[-/](\d{1,2})[-/](\d{1,2})/);
    if (fallback) {
      return `${fallback[1]}-${fallback[2].padStart(2, '0')}-${fallback[3].padStart(2, '0')}`;
    }

    return '';
  }

  function normalizeActivity(raw) {
    const str = String(raw || '').trim();
    if (!str) return 'Run';

    if (/^\d+$/.test(str) && SAMSUNG_EXERCISE_MAP[Number(str)]) {
      return SAMSUNG_EXERCISE_MAP[Number(str)];
    }

    const lower = str.toLowerCase();
    if (lower.includes('treadmill')) return 'Treadmill Run';
    if (lower.includes('trail')) return 'Trail Run';
    if (lower.includes('run') || lower.includes('jog')) return 'Run';
    if (lower.includes('cycl') || lower.includes('bike') || lower.includes('biking') || lower.includes('spin')) return 'Cycling';
    if (lower.includes('row')) return 'Rowing';
    if (lower.includes('stair')) return 'StairMaster';
    if (lower.includes('swim')) return 'Swim';
    if (lower.includes('ellip')) return 'Elliptical';
    if (lower.includes('walk') || lower.includes('hik')) return 'Walk';
    return 'Run';
  }

  function parseDurationMinutes(raw, headerName, isSamsung) {
    if (raw === null || raw === undefined) return 0;
    const str = String(raw).trim();
    if (!str) return 0;

    // HH:MM:SS or MM:SS format
    if (/^\d{1,2}:\d{2}(:\d{2})?$/.test(str)) {
      const parts = str.split(':').map(Number);
      if (parts.length === 3) {
        return Math.round((parts[0] * 60 + parts[1] + parts[2] / 60) * 10) / 10;
      }
      return Math.round((parts[0] + parts[1] / 60) * 10) / 10;
    }

    const num = Number(str.replace(/,/g, ''));
    if (isNaN(num) || num <= 0) return 0;

    const h = String(headerName || '').toLowerCase();
    if (h.includes('ms') || h.includes('millis') || isSamsung || num > 10000) {
      return Math.round((num / 60000) * 10) / 10;
    }
    if (
      h.includes('sec') ||
      h.includes('(s)') ||
      h === 'moving time' ||
      h === 'elapsed time' ||
      h === 'moving_time' ||
      h === 'elapsed_time'
    ) {
      return Math.round((num / 60) * 10) / 10;
    }
    // If header explicitly mentions min, keep as minutes
    if (h.includes('min')) {
      return Math.round(num * 10) / 10;
    }
    // Heuristic: values > 300 without unit are likely seconds
    if (num > 300) {
      return Math.round((num / 60) * 10) / 10;
    }
    return Math.round(num * 10) / 10;
  }

  function parseDistanceMiles(raw, headerName, isSamsung) {
    if (raw === null || raw === undefined) return 0;
    const str = String(raw).trim();
    if (!str) return 0;

    const num = Number(str.replace(/,/g, ''));
    if (isNaN(num) || num <= 0) return 0;

    const h = String(headerName || '').toLowerCase();
    if (h.includes('mi') && !h.includes('min')) {
      return Math.round(num * 100) / 100;
    }
    if (h.includes('km') || h.includes('kilometer')) {
      return Math.round(num * 0.621371 * 100) / 100;
    }
    if (h.includes('meter') || h.includes('(m)') || h.endsWith('_m') || isSamsung || num > 100) {
      return Math.round((num / 1609.344) * 100) / 100;
    }
    return Math.round(num * 100) / 100;
  }

  /* ==========================================================================
     GPX Parser
     ========================================================================== */

  function parseGPX(xmlText, fileName) {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) {
      throw new Error('Invalid GPX XML file.');
    }

    const trkName = doc.querySelector('trk > name')?.textContent?.trim() || '';
    const trkType = doc.querySelector('trk > type')?.textContent?.trim() || '';
    const metaTime = doc.querySelector('metadata > time')?.textContent?.trim() || '';

    const segments = Array.from(doc.querySelectorAll('trkseg'));
    const allTrackPoints = segments.length ? null : Array.from(doc.querySelectorAll('trkpt'));

    const groups = segments.length
      ? segments.map((seg) => Array.from(seg.querySelectorAll('trkpt')))
      : [allTrackPoints];

    let totalMiles = 0;
    let totalDurationMs = 0;
    let firstTimestamp = null;

    groups.forEach((pts) => {
      if (!pts || pts.length === 0) return;

      let prevLat = null;
      let prevLon = null;
      let prevTimeMs = null;
      let segStartMs = null;
      let segEndMs = null;

      pts.forEach((pt) => {
        const lat = Number(pt.getAttribute('lat'));
        const lon = Number(pt.getAttribute('lon'));
        const timeStr = pt.querySelector('time')?.textContent?.trim() || '';
        const tMs = timeStr ? Date.parse(timeStr) : NaN;

        if (!isNaN(tMs)) {
          if (firstTimestamp === null) firstTimestamp = tMs;
          if (segStartMs === null) segStartMs = tMs;
          segEndMs = tMs;
        }

        if (!isNaN(lat) && !isNaN(lon) && prevLat !== null && prevLon !== null) {
          const stepMi = haversineMiles(prevLat, prevLon, lat, lon);
          const dtSec = !isNaN(tMs) && prevTimeMs !== null ? (tMs - prevTimeMs) / 1000 : null;
          // Filter obvious single-point GPS teleport glitches (> 35 mph instant jump)
          const isGlitch = dtSec !== null && dtSec > 0 && stepMi / (dtSec / 3600) > 65;
          if (!isGlitch && stepMi >= 0) {
            totalMiles += stepMi;
          }
        }

        if (!isNaN(lat) && !isNaN(lon)) {
          prevLat = lat;
          prevLon = lon;
        }
        if (!isNaN(tMs)) {
          prevTimeMs = tMs;
        }
      });

      if (segStartMs !== null && segEndMs !== null && segEndMs > segStartMs) {
        totalDurationMs += segEndMs - segStartMs;
      }
    });

    if (totalMiles === 0 && totalDurationMs === 0) {
      throw new Error('No trackpoints with GPS/time data were found in this GPX file.');
    }

    const durationMin = Math.max(1, Math.round((totalDurationMs / 60000) * 10) / 10);
    const distanceMi = Math.round(totalMiles * 100) / 100;
    const date = firstTimestamp
      ? formatDateLocal(new Date(firstTimestamp))
      : parseDateToISO(metaTime) || App.Storage.getTodayISO();
    const activity = normalizeActivity(trkType || trkName || 'Run');
    const pace = formatPace(durationMin, distanceMi);
    const notes = trkName || `Imported from ${fileName || 'watch.gpx'}`;

    return {
      format: 'GPX',
      workouts: [
        {
          date,
          activity,
          durationMin,
          distanceMi,
          pace,
          source: 'Watch',
          notes,
          summaryLabel: `${date} • ${activity} • ${distanceMi} mi (${durationMin} min)`,
        },
      ],
    };
  }

  /* ==========================================================================
     CSV Parser (Samsung Health, Health Connect, Strava, Garmin, Generic)
     ========================================================================== */

  function parseCSVRows(text) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    const clean = text.replace(/^\uFEFF/, '');

    for (let i = 0; i < clean.length; i++) {
      const ch = clean[i];
      const next = clean[i + 1];

      if (inQuotes) {
        if (ch === '"' && next === '"') {
          field += '"';
          i += 1;
        } else if (ch === '"') {
          inQuotes = false;
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        row.push(field.trim());
        field = '';
      } else if (ch === '\r' && next === '\n') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
        i += 1;
      } else if (ch === '\n' || ch === '\r') {
        row.push(field.trim());
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }

    if (field.length > 0 || row.length > 0) {
      row.push(field.trim());
      rows.push(row);
    }

    return rows.filter((r) => r.some((cell) => cell !== ''));
  }

  function findColumnIndex(headers, candidates) {
    const normalized = headers.map((h) => h.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim());

    for (let c = 0; c < candidates.length; c++) {
      const target = candidates[c];
      const exactIdx = normalized.indexOf(target);
      if (exactIdx !== -1) return exactIdx;
    }

    for (let c = 0; c < candidates.length; c++) {
      const target = candidates[c];
      const partialIdx = normalized.findIndex((h) => h.includes(target));
      if (partialIdx !== -1) return partialIdx;
    }

    return -1;
  }

  function parseCSV(csvText, fileName) {
    const rows = parseCSVRows(csvText);
    if (rows.length < 2) {
      throw new Error('CSV file must contain a header row and at least one workout row.');
    }

    const isSamsungPreamble =
      String(rows[0][0] || '').toLowerCase().includes('com.samsung.') ||
      String(fileName || '').toLowerCase().includes('samsung');

    // Locate the real header row (handles Samsung Health 1-line metadata preamble)
    let headerRowIdx = 0;
    const headerHints = ['start_time', 'start time', 'date', 'duration', 'distance', 'exercise_type', 'activity'];
    for (let i = 0; i < Math.min(5, rows.length - 1); i++) {
      const joined = rows[i].join(' ').toLowerCase();
      const hits = headerHints.filter((hint) => joined.includes(hint)).length;
      if (hits >= 2) {
        headerRowIdx = i;
        break;
      }
    }

    const headers = rows[headerRowIdx];
    const isSamsung =
      isSamsungPreamble ||
      headers.some((h) => h.toLowerCase().includes('com.samsung.health.exercise'));

    const dateIdx = findColumnIndex(headers, [
      'start time',
      'activity date',
      'workout date',
      'date',
      'create time',
      'timestamp',
    ]);
    const activityIdx = findColumnIndex(headers, [
      'exercise type',
      'activity type',
      'workout type',
      'activity',
      'sport',
      'type',
    ]);
    const durationIdx = findColumnIndex(headers, [
      'duration min',
      'moving time',
      'elapsed time',
      'duration',
      'active time',
      'time',
    ]);
    const distanceIdx = findColumnIndex(headers, [
      'distance mi',
      'distance miles',
      'distance km',
      'distance m',
      'total distance',
      'distance',
    ]);
    const paceIdx = findColumnIndex(headers, ['avg pace', 'average pace', 'pace']);
    const notesIdx = findColumnIndex(headers, ['comment', 'notes', 'activity name', 'title', 'name', 'description']);

    if (durationIdx === -1 && distanceIdx === -1) {
      throw new Error('Could not recognize Duration or Distance columns in this CSV.');
    }

    const workouts = [];
    for (let r = headerRowIdx + 1; r < rows.length; r++) {
      const cols = rows[r];
      const durationMin =
        durationIdx !== -1 ? parseDurationMinutes(cols[durationIdx], headers[durationIdx], isSamsung) : 0;
      const distanceMi =
        distanceIdx !== -1 ? parseDistanceMiles(cols[distanceIdx], headers[distanceIdx], isSamsung) : 0;

      if (durationMin <= 0 && distanceMi <= 0) continue;

      const date = (dateIdx !== -1 && parseDateToISO(cols[dateIdx])) || App.Storage.getTodayISO();
      const activity = normalizeActivity(activityIdx !== -1 ? cols[activityIdx] : 'Run');
      const rawPace = paceIdx !== -1 ? String(cols[paceIdx] || '').trim() : '';
      const pace = rawPace || formatPace(durationMin, distanceMi);
      const notes = (notesIdx !== -1 ? String(cols[notesIdx] || '').trim() : '') || `Imported from ${fileName || 'watch.csv'}`;

      workouts.push({
        date,
        activity,
        durationMin,
        distanceMi,
        pace,
        source: 'Watch',
        notes,
        summaryLabel: `${date} • ${activity} • ${distanceMi ? distanceMi + ' mi' : durationMin + ' min'}${durationMin ? ' (' + durationMin + 'm)' : ''}`,
      });
    }

    if (workouts.length === 0) {
      throw new Error('No valid cardio rows were found in this CSV file.');
    }

    // Sort newest first
    workouts.sort((a, b) => (b.date || '').localeCompare(a.date || ''));

    return {
      format: isSamsung ? 'Samsung Health CSV' : 'CSV',
      workouts,
    };
  }

  async function parseWatchFile(file) {
    if (!file) throw new Error('No file selected.');
    const text = await file.text();
    const name = file.name || '';
    const lower = name.toLowerCase();

    if (lower.endsWith('.gpx') || text.trim().startsWith('<?xml') || text.includes('<gpx')) {
      return parseGPX(text, name);
    }
    if (lower.endsWith('.csv') || text.includes(',')) {
      return parseCSV(text, name);
    }
    throw new Error('Unsupported file type. Please upload a .GPX or .CSV workout export.');
  }

  App.Parsers = {
    parseWatchFile,
    parseGPX,
    parseCSV,
    formatPace,
    haversineMiles,
  };
})(window);
