// nutritionEngine.js — v2: Recomp progress, calorie intake/balance

const MET = { running: 9.8, gym: 6.0, walking: 3.5 };

const PROTEIN_PER_KG = { lose: 2.0, maintain: 1.4, build: 2.0 };

export function calculateBMR(profile) {
  const { weight, height, age, gender } = profile;
  const base = 10 * weight + 6.25 * height - 5 * age;
  return Math.round(gender === 'female' ? base - 161 : base + 5);
}

export function calculateActivityCalories(profile, activity) {
  const w = profile.weight;
  let total = 0;
  if (activity.gymHours) total += MET.gym * w * activity.gymHours;
  if (activity.runningMins) total += MET.running * w * (activity.runningMins / 60);
  if (activity.walkingMins) total += MET.walking * w * (activity.walkingMins / 60);
  return Math.round(total);
}

export function calculateTDEE(profile, activity) {
  const bmr = calculateBMR(profile);
  const activityCals = calculateActivityCalories(profile, activity);
  return Math.round(bmr + activityCals);
}

export function calculateProteinTarget(profile) {
  // For body recomp: 2g per kg of target lean mass
  const targetLean = profile.targetLeanMass || profile.weight * 0.75;
  const grams = Math.round(targetLean * PROTEIN_PER_KG.build);
  return { min: Math.round(grams * 0.85), max: Math.round(grams * 1.15), recommended: grams };
}

export function calculateMacroTargets(profile, totalCalories) {
  // Body recomp: high protein, moderate carbs, moderate fat
  // Protein: 2g/kg target lean mass (fixed), rest split carbs 45% / fat 25%
  const proteinGrams = calculateProteinTarget(profile).recommended;
  const proteinCals = proteinGrams * 4;
  const remaining = totalCalories - proteinCals;
  const carbsCals = remaining * 0.62;
  const fatCals = remaining * 0.38;
  return {
    protein: { grams: proteinGrams, calories: proteinCals, percent: Math.round(proteinCals / totalCalories * 100) },
    carbs: { grams: Math.round(carbsCals / 4), calories: Math.round(carbsCals), percent: Math.round(carbsCals / totalCalories * 100) },
    fat: { grams: Math.round(fatCals / 9), calories: Math.round(fatCals), percent: Math.round(fatCals / totalCalories * 100) },
  };
}

// --- Recomp Goal Progress ---
export function calculateGoalProgress(profile) {
  const {
    currentLeanMass = 31.8, targetLeanMass = 34,
    currentBodyFat = 24.3, targetBodyFat = 18,
    goalStartDate, goalEndDate
  } = profile;

  const muscleGainNeeded = targetLeanMass - currentLeanMass;
  const fatLossNeeded = currentBodyFat - targetBodyFat;

  const now = new Date();
  const start = new Date(goalStartDate);
  const end = new Date(goalEndDate);
  const totalDays = Math.max(1, Math.ceil((end - start) / 86400000));
  const elapsed = Math.max(0, Math.ceil((now - start) / 86400000));
  const remaining = Math.max(0, totalDays - elapsed);
  const timeProgress = Math.min(100, Math.round(elapsed / totalDays * 100));

  return {
    muscleGainNeeded: Math.round(muscleGainNeeded * 10) / 10,
    fatLossNeeded: Math.round(fatLossNeeded * 10) / 10,
    currentLeanMass, targetLeanMass,
    currentBodyFat, targetBodyFat,
    totalDays, elapsed, remaining, timeProgress,
    goalStartDate, goalEndDate,
  };
}

export function calculateCalorieBalance(caloriesIn, caloriesBurned) {
  return { intake: caloriesIn, burned: caloriesBurned, net: caloriesIn - caloriesBurned };
}

export function getActivityLevel(activity) {
  const totalMins = (activity.gymHours || 0) * 60 + (activity.walkingMins || 0) + (activity.runningMins || 0);
  if (totalMins === 0) return 'sedentary';
  if (totalMins < 30) return 'light';
  if (totalMins < 60) return 'moderate';
  if (totalMins < 120) return 'active';
  return 'very_active';
}

export function getActivityLevelLabel(level) {
  return { sedentary: 'Sedentary', light: 'Lightly Active', moderate: 'Moderate', active: 'Active', very_active: 'Very Active' }[level] || 'Unknown';
}

// Target daily calories for recomp (slight surplus on training days, deficit on rest)
export function getRecompCalorieTarget(profile, activity) {
  const bmr = calculateBMR(profile);
  const actCals = calculateActivityCalories(profile, activity);
  const totalMins = (activity.gymHours || 0) * 60 + (activity.runningMins || 0) + (activity.walkingMins || 0);
  // Training day: slight surplus (+200), rest day: slight deficit (-300)
  const adjustment = totalMins >= 30 ? 200 : -300;
  return Math.round(bmr + actCals + adjustment);
}
