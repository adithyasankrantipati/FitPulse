// nutrition.js — v2: Food search hub with daily meal plan vs remaining targets
import Chart from 'chart.js/auto';
import { getActivities, getRunningData, getProfile, getActivityByDate, getMealTotals } from '../utils/storage.js';
import { getToday } from '../utils/dateUtils.js';
import { calculateTDEE, calculateProteinTarget, calculateMacroTargets, calculateActivityCalories, getRecompCalorieTarget, getActivityLevel, getActivityLevelLabel } from '../utils/nutritionEngine.js';
import { searchFoods, getHighProteinFoods } from '../utils/foodDatabase.js';
import { animateCountUp } from '../utils/animations.js';

let macroChart = null;

export function renderNutrition(container) {
  const profile = getProfile();
  const today = getToday();
  const todayAct = getActivityByDate(today) || { gymHours: 0, runningMins: 0, walkingMins: 0, meals: {} };

  const mealTotals = getMealTotals(todayAct);
  const calorieTarget = getRecompCalorieTarget(profile, todayAct);
  const proteinTarget = calculateProteinTarget(profile);
  const macros = calculateMacroTargets(profile, calorieTarget);
  const level = getActivityLevel(todayAct);

  // Remaining needs
  const proteinRemaining = Math.max(0, macros.protein.grams - mealTotals.protein);
  const calRemaining = Math.max(0, calorieTarget - mealTotals.calories);

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Nutrition</h1>
      <p class="page-subtitle">Smart nutrition recommendations based on your movement</p>
    </div>

    <div class="nutrition-summary">
      <div class="nutrition-card">
        <div class="nutrition-card-title">🎯 Calorie Target</div>
        <div class="nutrition-card-value calorie-color" id="nc-cal">0</div>
        <div class="nutrition-card-sub">Eaten: ${mealTotals.calories} kcal · Remaining: ${calRemaining} kcal</div>
      </div>
      <div class="nutrition-card">
        <div class="nutrition-card-title">🥩 Protein Target</div>
        <div class="nutrition-card-value protein-color" id="nc-protein">0</div>
        <div class="nutrition-card-sub">Eaten: ${mealTotals.protein}g · Remaining: ${proteinRemaining}g</div>
      </div>
      <div class="nutrition-card">
        <div class="nutrition-card-title">⚡ Activity Level</div>
        <div class="nutrition-card-value" style="font-size:var(--fs-xl)">${getActivityLevelLabel(level)}</div>
        <div class="nutrition-card-sub">Gym: ${todayAct.gymHours || 0}h · Walk: ${todayAct.walkingMins || 0}m · Run: ${todayAct.runningMins || 0}m</div>
      </div>
    </div>

    <div class="macro-section">
      <div class="macro-chart-card">
        <div class="section-title">Macro Breakdown</div>
        <div class="macro-chart-container"><canvas id="macro-chart"></canvas></div>
        <div class="macro-list">
          <div class="macro-item"><div class="macro-item-left"><div class="macro-dot" style="background:var(--accent-running)"></div><span class="macro-name">Protein</span></div><span class="macro-value">${mealTotals.protein}g / ${macros.protein.grams}g (${macros.protein.percent}%)</span></div>
          <div class="macro-item"><div class="macro-item-left"><div class="macro-dot" style="background:var(--accent-walking)"></div><span class="macro-name">Carbs</span></div><span class="macro-value">${mealTotals.carbs}g / ${macros.carbs.grams}g (${macros.carbs.percent}%)</span></div>
          <div class="macro-item"><div class="macro-item-left"><div class="macro-dot" style="background:var(--accent-nutrition)"></div><span class="macro-name">Fat</span></div><span class="macro-value">${mealTotals.fat}g / ${macros.fat.grams}g (${macros.fat.percent}%)</span></div>
        </div>
      </div>

      <div class="food-suggestions">
        <div class="section-title">🍗 Protein-Rich Foods</div>
        <div class="section-subtitle">Recommended to hit your ${proteinTarget.recommended}g protein target</div>
        <div class="suggestion-list" id="suggestion-list"></div>
      </div>
    </div>

    <div class="food-search-section">
      <div class="section-title">🔍 Search Foods</div>
      <div class="section-subtitle">${profile.edamamAppId ? 'Powered by Edamam' : 'Using local database · Add Edamam API keys in Settings for broader search'}</div>
      <div class="food-search-bar">
        <input type="text" class="input food-search-input" id="food-search" placeholder="Search for a food..." />
        <button class="btn btn-primary" id="food-search-btn">Search</button>
      </div>
      <div id="food-results" class="food-results"></div>
      ${profile.edamamAppId ? '<div class="edamam-badge">Powered by <a href="https://www.edamam.com" target="_blank">Edamam</a></div>' : ''}
    </div>
  `;

  // Animate
  setTimeout(() => {
    animateCountUp(document.getElementById('nc-cal'), calorieTarget, 800, ' kcal');
    animateCountUp(document.getElementById('nc-protein'), proteinTarget.recommended, 800, 'g');
  }, 200);

  // Macro chart
  const ctx = document.getElementById('macro-chart');
  if (macroChart) macroChart.destroy();
  macroChart = new Chart(ctx, {
    type: 'doughnut',
    data: {
      labels: ['Protein', 'Carbs', 'Fat'],
      datasets: [{
        data: [macros.protein.percent, macros.carbs.percent, macros.fat.percent],
        backgroundColor: ['rgba(34,211,238,0.8)', 'rgba(52,211,153,0.8)', 'rgba(251,146,60,0.8)'],
        borderWidth: 0, hoverOffset: 8
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '70%',
      plugins: { legend: { display: false }, tooltip: { backgroundColor: 'rgba(16,16,30,0.95)', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, padding: 10, cornerRadius: 8 } },
      animation: { animateRotate: true, duration: 1000 }
    }
  });

  // Suggestions
  const suggestions = getHighProteinFoods();
  document.getElementById('suggestion-list').innerHTML = suggestions.map(f => `
    <div class="suggestion-item">
      <div class="suggestion-info">
        <span class="suggestion-emoji">${f.emoji || '🍽️'}</span>
        <div><div class="suggestion-name">${f.name}</div><div class="suggestion-detail">${f.serving} · ${f.calories} kcal</div></div>
      </div>
      <span class="suggestion-protein">${f.protein}g protein</span>
    </div>
  `).join('');

  // Search
  const searchInput = document.getElementById('food-search');
  const searchBtn = document.getElementById('food-search-btn');
  const resultsDiv = document.getElementById('food-results');

  async function doSearch() {
    const q = searchInput.value.trim();
    if (!q) return;
    resultsDiv.innerHTML = '<div class="food-search-loading">Searching...</div>';
    try {
      const foods = await searchFoods(q, profile);
      if (!foods.length) { resultsDiv.innerHTML = '<div class="food-search-loading">No results</div>'; return; }
      resultsDiv.innerHTML = foods.map(f => `
        <div class="food-card">
          <div class="food-card-name">${f.name}</div>
          <div class="food-card-serving">${f.serving} · ${f.category || ''}</div>
          <div class="food-card-macros">
            <span class="food-macro protein">P: <span>${f.protein}g</span></span>
            <span class="food-macro carbs">C: <span>${f.carbs}g</span></span>
            <span class="food-macro fat">F: <span>${f.fat}g</span></span>
            <span class="food-macro cal">🔥 <span>${f.calories}</span></span>
          </div>
        </div>
      `).join('');
    } catch (err) {
      resultsDiv.innerHTML = `<div class="food-search-error">Error: ${err.message}</div>`;
    }
  }

  searchBtn.onclick = doSearch;
  searchInput.onkeydown = (e) => { if (e.key === 'Enter') doSearch(); };
}
