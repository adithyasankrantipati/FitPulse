// csvParser.js — Runkeeper CSV parsing logic
import Papa from 'papaparse';

export function parseRunKeeperCSV(file) {
  return new Promise((resolve, reject) => {
    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete(results) {
        try {
          const runs = results.data
            .filter(row => {
              const type = (row['Type'] || row['Activity Type'] || '').toLowerCase();
              return type.includes('run') || type.includes('jog');
            })
            .map(row => {
              const dateRaw = row['Date'] || row['date'] || '';
              const date = parseRunDate(dateRaw);
              const distance = parseFloat(row['Distance (km)'] || row['Distance (mi)'] || row['Distance'] || 0);
              const duration = row['Duration'] || row['Time'] || '';
              const pace = row['Average Pace'] || row['Avg Pace'] || '';
              const calories = parseInt(row['Calories Burned'] || row['Calories'] || 0, 10);
              const type = row['Type'] || row['Activity Type'] || 'Running';

              return {
                date,
                distance: Math.round(distance * 100) / 100,
                duration,
                durationMins: parseDurationToMins(duration),
                pace,
                calories: calories || 0,
                type,
              };
            })
            .filter(r => r.date);

          resolve({
            runs,
            totalRuns: runs.length,
            totalDistance: Math.round(runs.reduce((s, r) => s + r.distance, 0) * 100) / 100,
            totalDuration: runs.reduce((s, r) => s + r.durationMins, 0),
            dateRange: runs.length ? {
              from: runs[runs.length - 1].date,
              to: runs[0].date
            } : null
          });
        } catch (err) {
          reject(new Error('Failed to parse CSV: ' + err.message));
        }
      },
      error(err) { reject(err); }
    });
  });
}

function parseRunDate(dateStr) {
  if (!dateStr) return null;
  try {
    // Try ISO format first
    const d = new Date(dateStr);
    if (!isNaN(d.getTime())) return d.toISOString().split('T')[0];
    // Try common formats
    const parts = dateStr.split(/[\/\-]/);
    if (parts.length === 3) {
      const [a, b, c] = parts.map(Number);
      if (a > 31) return `${a}-${String(b).padStart(2,'0')}-${String(c).padStart(2,'0')}`;
      if (c > 31) return `${c}-${String(a).padStart(2,'0')}-${String(b).padStart(2,'0')}`;
    }
    return null;
  } catch { return null; }
}

function parseDurationToMins(dur) {
  if (!dur) return 0;
  // Handle HH:MM:SS
  const parts = dur.split(':').map(Number);
  if (parts.length === 3) return parts[0] * 60 + parts[1] + parts[2] / 60;
  if (parts.length === 2) return parts[0] + parts[1] / 60;
  return parseFloat(dur) || 0;
}
