// dashboard.js — v2: Daily-only view with goal progress, macro rings, calorie balance
import { getActivities, getRunningData, getProfile, getActivityByDate, getMealTotals } from '../utils/storage.js';
import { getToday, getStreakCount, formatDuration } from '../utils/dateUtils.js';
import { calculateTDEE, calculateActivityCalories, calculateMacroTargets, calculateProteinTarget, calculateGoalProgress, calculateCalorieBalance, getRecompCalorieTarget, getActivityLevel, getActivityLevelLabel } from '../utils/nutritionEngine.js';
import { createGoalProgress } from '../components/goalProgress.js';
import { createMacroRings } from '../components/progressRing.js';
import { animateCountUp } from '../utils/animations.js';

export function renderDashboard(container) {
  const profile = getProfile();
  const activities = getActivities();
  const runs = getRunningData();
  const today = getToday();
  const todayAct = getActivityByDate(today) || { gymHours: 0, runningMins: 0, walkingMins: 0, sleepHours: 0, waterLitres: 0, meals: { breakfast: [], lunch: [], dinner: [], snacks: [] } };
  const todayRuns = runs.filter(r => r.date === today);
  const todayRunMins = todayRuns.reduce((s, r) => s + r.durationMins, 0);
  const actWithRun = { ...todayAct, runningMins: (todayAct.runningMins || 0) + todayRunMins };

  // Calculations
  const mealTotals = getMealTotals(todayAct);
  const caloriesBurned = calculateTDEE(profile, actWithRun);
  const activityCals = calculateActivityCalories(profile, actWithRun);
  const calorieTarget = getRecompCalorieTarget(profile, actWithRun);
  const proteinTarget = calculateProteinTarget(profile);
  const macroTargets = calculateMacroTargets(profile, calorieTarget);
  const balance = calculateCalorieBalance(mealTotals.calories, caloriesBurned);
  const goalData = calculateGoalProgress(profile);
  const streak = getStreakCount(activities);
  const level = getActivityLevel(actWithRun);

  // Meal counts
  const bfCount = (todayAct.meals?.breakfast || []).length;
  const lnCount = (todayAct.meals?.lunch || []).length;
  const dnCount = (todayAct.meals?.dinner || []).length;
  const snCount = (todayAct.meals?.snacks || []).length;
  const bfCal = (todayAct.meals?.breakfast || []).reduce((s, f) => s + (f.calories || 0), 0);
  const lnCal = (todayAct.meals?.lunch || []).reduce((s, f) => s + (f.calories || 0), 0);
  const dnCal = (todayAct.meals?.dinner || []).reduce((s, f) => s + (f.calories || 0), 0);
  const snCal = (todayAct.meals?.snacks || []).reduce((s, f) => s + (f.calories || 0), 0);

  const dateLabel = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Today's Dashboard</h1>
      <p class="page-subtitle">${dateLabel} · ${getActivityLevelLabel(level)} · 🔥 ${streak} day streak</p>
    </div>

    <!-- Goal Progress -->
    <div class="dashboard-goal">${createGoalProgress(goalData)}</div>

    <!-- Daily Stats -->
    <div class="daily-stats">
      <div class="daily-stat-card">
        <div class="daily-stat-icon">🏋️</div>
        <div class="daily-stat-value" style="color:var(--accent-gym)" id="ds-gym">${todayAct.gymHours || 0}</div>
        <div class="daily-stat-label">Gym hrs</div>
      </div>
      <div class="daily-stat-card">
        <div class="daily-stat-icon">🏃</div>
        <div class="daily-stat-value" style="color:var(--accent-running)" id="ds-run">${(todayAct.runningMins || 0) + todayRunMins}</div>
        <div class="daily-stat-label">Run mins</div>
      </div>
      <div class="daily-stat-card">
        <div class="daily-stat-icon">🚶</div>
        <div class="daily-stat-value" style="color:var(--accent-walking)" id="ds-walk">${todayAct.walkingMins || 0}</div>
        <div class="daily-stat-label">Walk mins</div>
      </div>
      <div class="daily-stat-card">
        <div class="daily-stat-icon">😴</div>
        <div class="daily-stat-value" style="color:#818cf8" id="ds-sleep">${todayAct.sleepHours || 0}</div>
        <div class="daily-stat-label">Sleep hrs</div>
      </div>
      <div class="daily-stat-card">
        <div class="daily-stat-icon">💧</div>
        <div class="daily-stat-value" style="color:#38bdf8" id="ds-water">${todayAct.waterLitres || 0}</div>
        <div class="daily-stat-label">Water L</div>
      </div>
      <div class="daily-stat-card">
        <div class="daily-stat-icon">🔥</div>
        <div class="daily-stat-value" style="color:var(--accent-nutrition)" id="ds-cals">0</div>
        <div class="daily-stat-label">Cal burned</div>
      </div>
    </div>

    <!-- Macros & Calorie Balance -->
    <div class="dashboard-grid-2">
      <div class="dashboard-section">
        <div class="dashboard-section-title">🎯 Daily Macros</div>
        ${createMacroRings(macroTargets, mealTotals)}
        <div style="text-align:center;margin-top:var(--space-lg)">
          <div style="font-size:var(--fs-sm);color:var(--text-secondary)">Calories from food</div>
          <div style="font-size:var(--fs-xl);font-weight:700" id="ds-intake">${mealTotals.calories}</div>
          <div style="font-size:var(--fs-xs);color:var(--text-tertiary)">Target: ${calorieTarget} kcal</div>
        </div>
      </div>

      <div class="dashboard-section calorie-balance-card">
        <div class="dashboard-section-title">⚖️ Calorie Balance</div>
        <div class="calorie-balance-bar">
          <div class="cal-bar-section">
            <div class="cal-bar-label">Intake</div>
            <div class="cal-bar-value" style="color:var(--accent-walking)">${mealTotals.calories}</div>
            <div class="cal-bar-track"><div class="cal-bar-fill-in" style="width:${Math.min(100, (mealTotals.calories / Math.max(1, calorieTarget)) * 100)}%"></div></div>
          </div>
          <div class="cal-bar-vs">vs</div>
          <div class="cal-bar-section">
            <div class="cal-bar-label">Burned</div>
            <div class="cal-bar-value" style="color:var(--accent-nutrition)">${caloriesBurned}</div>
            <div class="cal-bar-track"><div class="cal-bar-fill-out" style="width:${Math.min(100, (caloriesBurned / Math.max(1, calorieTarget * 1.5)) * 100)}%"></div></div>
          </div>
        </div>
        <div class="cal-net ${balance.net >= 0 ? 'surplus' : 'deficit'}">
          <div class="cal-net-value">${balance.net >= 0 ? '+' : ''}${balance.net} kcal</div>
          <div class="cal-net-label">${balance.net >= 0 ? 'Calorie Surplus' : 'Calorie Deficit'}</div>
        </div>
      </div>
    </div>

    <!-- Meals Summary -->
    <div class="dashboard-section" style="margin-bottom:var(--space-2xl)">
      <div class="dashboard-section-title">🍽️ Today's Meals</div>
      <div class="meals-summary">
        <div class="meal-summary-item">
          <div class="meal-summary-emoji">🌅</div>
          <div class="meal-summary-name">Breakfast</div>
          <div class="meal-summary-cal">${bfCal > 0 ? bfCal + ' kcal' : '—'}</div>
          <div class="meal-summary-items">${bfCount} item${bfCount !== 1 ? 's' : ''}</div>
        </div>
        <div class="meal-summary-item">
          <div class="meal-summary-emoji">☀️</div>
          <div class="meal-summary-name">Lunch</div>
          <div class="meal-summary-cal">${lnCal > 0 ? lnCal + ' kcal' : '—'}</div>
          <div class="meal-summary-items">${lnCount} item${lnCount !== 1 ? 's' : ''}</div>
        </div>
        <div class="meal-summary-item">
          <div class="meal-summary-emoji">🌙</div>
          <div class="meal-summary-name">Dinner</div>
          <div class="meal-summary-cal">${dnCal > 0 ? dnCal + ' kcal' : '—'}</div>
          <div class="meal-summary-items">${dnCount} item${dnCount !== 1 ? 's' : ''}</div>
        </div>
        <div class="meal-summary-item">
          <div class="meal-summary-emoji">🍎</div>
          <div class="meal-summary-name">Snacks</div>
          <div class="meal-summary-cal">${snCal > 0 ? snCal + ' kcal' : '—'}</div>
          <div class="meal-summary-items">${snCount} item${snCount !== 1 ? 's' : ''}</div>
        </div>
      </div>
    </div>
  `;

  // Animate burned calories
  setTimeout(() => {
    animateCountUp(document.getElementById('ds-cals'), activityCals, 800);
  }, 300);
}
