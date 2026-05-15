// storage.js — localStorage CRUD helpers (v2: meals, sleep, water, recomp goals)
const STORAGE_KEYS = {
  ACTIVITIES: 'fitpulse_activities',
  RUNNING: 'fitpulse_running',
  PROFILE: 'fitpulse_profile',
  SETTINGS: 'fitpulse_settings',
  MEASUREMENTS: 'fitpulse_measurements',
};

function getItem(key) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : null;
  } catch { return null; }
}

function setItem(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); return true; }
  catch { return false; }
}

function removeItem(key) { localStorage.removeItem(key); }

// --- Activities ---
export function getActivities() { return getItem(STORAGE_KEYS.ACTIVITIES) || []; }

export function saveActivity(activity) {
  const activities = getActivities();
  const idx = activities.findIndex(a => a.date === activity.date);
  if (idx >= 0) activities[idx] = { ...activities[idx], ...activity };
  else activities.push(activity);
  activities.sort((a, b) => b.date.localeCompare(a.date));
  setItem(STORAGE_KEYS.ACTIVITIES, activities);
  return activities;
}

export function deleteActivity(date) {
  const activities = getActivities().filter(a => a.date !== date);
  setItem(STORAGE_KEYS.ACTIVITIES, activities);
  return activities;
}

export function getActivityByDate(date) {
  return getActivities().find(a => a.date === date) || null;
}

// --- Running Data ---
export function getRunningData() { return getItem(STORAGE_KEYS.RUNNING) || []; }

export function saveRunningData(runs) {
  runs.sort((a, b) => b.date.localeCompare(a.date));
  setItem(STORAGE_KEYS.RUNNING, runs);
}

export function appendRunningData(newRuns) {
  const existing = getRunningData();
  const existingDates = new Set(existing.map(r => r.date + r.duration));
  const unique = newRuns.filter(r => !existingDates.has(r.date + r.duration));
  const merged = [...existing, ...unique];
  merged.sort((a, b) => b.date.localeCompare(a.date));
  setItem(STORAGE_KEYS.RUNNING, merged);
  return merged;
}

// --- Profile (v2: recomp goals) ---
function getDefaultProfile() {
  const now = new Date();
  const end = new Date(); end.setMonth(end.getMonth() + 3);
  return {
    weight: 70, height: 170, age: 28, gender: 'male',
    currentLeanMass: 31.8, targetLeanMass: 34.0,
    currentBodyFat: 24.3, targetBodyFat: 18.0,
    goalStartDate: now.toISOString().split('T')[0],
    goalEndDate: end.toISOString().split('T')[0],
    edamamAppId: '', edamamAppKey: ''
  };
}

export function getProfile() {
  const stored = getItem(STORAGE_KEYS.PROFILE);
  if (!stored) return getDefaultProfile();
  // Merge defaults to fill any missing fields from older versions
  return { ...getDefaultProfile(), ...stored };
}

export function saveProfile(profile) { setItem(STORAGE_KEYS.PROFILE, profile); }

// --- Measurements History ---
export function getMeasurements() { return getItem(STORAGE_KEYS.MEASUREMENTS) || []; }

export function saveMeasurement(m) {
  const all = getMeasurements();
  const idx = all.findIndex(x => x.date === m.date);
  if (idx >= 0) all[idx] = { ...all[idx], ...m };
  else all.push(m);
  all.sort((a, b) => b.date.localeCompare(a.date));
  setItem(STORAGE_KEYS.MEASUREMENTS, all);
  return all;
}

// --- Settings ---
export function getSettings() {
  return getItem(STORAGE_KEYS.SETTINGS) || { theme: 'dark' };
}

export function saveSettings(settings) { setItem(STORAGE_KEYS.SETTINGS, settings); }

// --- Export / Import ---
export function exportAllData() {
  return JSON.stringify({
    activities: getActivities(),
    running: getRunningData(),
    profile: getProfile(),
    measurements: getMeasurements(),
    settings: getSettings(),
    exportDate: new Date().toISOString(),
    version: '2.0'
  }, null, 2);
}

export function importAllData(jsonStr) {
  const data = JSON.parse(jsonStr);
  if (data.activities) setItem(STORAGE_KEYS.ACTIVITIES, data.activities);
  if (data.running) setItem(STORAGE_KEYS.RUNNING, data.running);
  if (data.profile) setItem(STORAGE_KEYS.PROFILE, data.profile);
  if (data.measurements) setItem(STORAGE_KEYS.MEASUREMENTS, data.measurements);
  if (data.settings) setItem(STORAGE_KEYS.SETTINGS, data.settings);
  return true;
}

export function clearAllData() {
  Object.values(STORAGE_KEYS).forEach(removeItem);
}

// --- Helpers ---
export function createEmptyActivity(date) {
  return {
    date,
    gymHours: 0,
    runningMins: 0,
    walkingMins: 0,
    sleepHours: 0,
    waterLitres: 0,
    meals: { breakfast: [], lunch: [], dinner: [], snacks: [] },
    notes: '',
    updatedAt: new Date().toISOString()
  };
}

export function getMealTotals(activity) {
  if (!activity || !activity.meals) return { calories: 0, protein: 0, carbs: 0, fat: 0 };
  const allFoods = [
    ...(activity.meals.breakfast || []),
    ...(activity.meals.lunch || []),
    ...(activity.meals.dinner || []),
    ...(activity.meals.snacks || []),
  ];
  return {
    calories: Math.round(allFoods.reduce((s, f) => s + (f.calories || 0), 0)),
    protein: Math.round(allFoods.reduce((s, f) => s + (f.protein || 0), 0) * 10) / 10,
    carbs: Math.round(allFoods.reduce((s, f) => s + (f.carbs || 0), 0) * 10) / 10,
    fat: Math.round(allFoods.reduce((s, f) => s + (f.fat || 0), 0) * 10) / 10,
  };
}
