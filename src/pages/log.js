// log.js — v2: Expanded daily logging with meals, sleep, water
import { getActivities, saveActivity, deleteActivity, getActivityByDate, createEmptyActivity, getMealTotals } from '../utils/storage.js';
import { getToday, getRelativeDay, formatDate } from '../utils/dateUtils.js';
import { getProfile } from '../utils/storage.js';
import { searchFoods } from '../utils/foodDatabase.js';
import { showToast } from '../components/toast.js';
import { showModal } from '../components/modal.js';

let currentActivity = null;
let currentDate = null;

export function renderLog(container) {
  currentDate = getToday();
  currentActivity = getActivityByDate(currentDate) || createEmptyActivity(currentDate);
  const activities = getActivities();

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Activity Log</h1>
      <p class="page-subtitle">Log your daily activities, meals, and wellness</p>
    </div>

    <!-- Daily Totals Banner -->
    <div class="log-daily-totals" id="daily-totals">${renderDailyTotals()}</div>

    <div class="log-form-card">
      <div class="log-form-header">
        <div class="log-form-title">📅 Log Activity</div>
        <input type="date" class="input" id="log-date" value="${currentDate}" style="width:auto" />
      </div>

      <!-- Activity Sliders -->
      <div class="log-activity-grid">
        ${renderSlider('gym', '🏋️ Gym', currentActivity.gymHours || 0, 'h', 0, 4, 0.25, 'gym', [
          {v: 0.5, l: '30m'}, {v: 1, l: '1h'}, {v: 1.5, l: '1.5h'}, {v: 2, l: '2h'}
        ])}
        ${renderSlider('run', '🏃 Running', currentActivity.runningMins || 0, 'm', 0, 120, 5, 'run', [
          {v: 15, l: '15m'}, {v: 30, l: '30m'}, {v: 45, l: '45m'}, {v: 60, l: '1h'}
        ])}
        ${renderSlider('walk', '🚶 Walking', currentActivity.walkingMins || 0, 'm', 0, 180, 5, 'walk', [
          {v: 15, l: '15m'}, {v: 30, l: '30m'}, {v: 45, l: '45m'}, {v: 60, l: '1h'}
        ])}
      </div>

      <!-- Wellness -->
      <div class="log-wellness-grid">
        ${renderSlider('sleep', '😴 Sleep', currentActivity.sleepHours || 0, 'h', 0, 12, 0.5, 'sleep', [
          {v: 6, l: '6h'}, {v: 7, l: '7h'}, {v: 7.5, l: '7.5h'}, {v: 8, l: '8h'}
        ])}
        ${renderSlider('water', '💧 Water', currentActivity.waterLitres || 0, 'L', 0, 5, 0.25, 'water', [
          {v: 1, l: '1L'}, {v: 2, l: '2L'}, {v: 3, l: '3L'}, {v: 4, l: '4L'}
        ])}
      </div>
    </div>

    <!-- Meal Logging -->
    <div class="log-form-card log-meals-section">
      <div class="log-form-title" style="margin-bottom:var(--space-lg)">🍽️ Meals</div>
      ${renderMealSection('breakfast', '🌅 Breakfast', currentActivity.meals?.breakfast || [])}
      ${renderMealSection('lunch', '☀️ Lunch', currentActivity.meals?.lunch || [])}
      ${renderMealSection('dinner', '🌙 Dinner', currentActivity.meals?.dinner || [])}
      ${renderMealSection('snacks', '🍎 Snacks', currentActivity.meals?.snacks || [])}
    </div>

    <!-- Notes & Save -->
    <div class="log-form-card">
      <div class="log-notes">
        <textarea class="input" id="log-notes" placeholder="Notes (optional)...">${currentActivity.notes || ''}</textarea>
      </div>
      <div class="log-form-actions">
        <button class="btn btn-primary btn-lg" id="save-log">💾 Save Today's Log</button>
      </div>
    </div>

    <!-- History -->
    <div class="log-history">
      <div class="log-history-header"><div class="log-history-title">Recent Entries</div></div>
      <div id="history-list"></div>
    </div>
  `;

  bindEvents(activities);
  renderHistoryList(activities);
}

function renderSlider(id, label, value, unit, min, max, step, colorClass, quickBtns) {
  return `
    <div class="log-field">
      <div class="log-field-label">${label}</div>
      <div class="log-slider-value ${colorClass}-color" id="${id}-value">${value}${unit}</div>
      <input type="range" class="log-slider ${colorClass}-slider" id="${id}-slider" min="${min}" max="${max}" step="${step}" value="${value}" />
      <div class="log-quick-btns">
        ${quickBtns.map(b => `<button class="log-quick-btn" data-target="${id}" data-val="${b.v}">${b.l}</button>`).join('')}
      </div>
    </div>
  `;
}

function renderMealSection(mealKey, title, items) {
  return `
    <div class="log-meal-card" id="meal-${mealKey}">
      <div class="log-meal-header">
        <div class="log-meal-title">${title}</div>
        <div class="log-meal-total" id="meal-total-${mealKey}">${items.reduce((s,f) => s + (f.calories||0), 0)} kcal · ${items.length} items</div>
      </div>
      <div class="log-meal-search">
        <input type="text" class="input" id="meal-search-${mealKey}" placeholder="Search food..." style="padding:7px 12px;font-size:var(--fs-sm)" />
        <button class="btn btn-secondary btn-sm" id="meal-search-btn-${mealKey}">Search</button>
      </div>
      <div class="log-meal-results" id="meal-results-${mealKey}" style="display:none"></div>
      <div class="log-meal-items" id="meal-items-${mealKey}">
        ${items.length ? items.map((f, i) => renderMealItem(mealKey, f, i)).join('') : '<div class="log-meal-empty">No items added</div>'}
      </div>
    </div>
  `;
}

function renderMealItem(mealKey, food, index) {
  return `
    <div class="log-meal-item">
      <div class="log-meal-item-info">
        <span>${food.name}</span>
        <span style="font-size:var(--fs-xs);color:var(--text-tertiary)">${food.serving || ''}</span>
      </div>
      <div class="log-meal-item-macros">
        <span style="color:var(--accent-running)">P:${food.protein}g</span>
        <span style="color:var(--accent-walking)">C:${food.carbs}g</span>
        <span style="color:var(--accent-nutrition)">F:${food.fat}g</span>
        <span>${food.calories} kcal</span>
      </div>
      <button class="log-meal-item-remove" data-meal="${mealKey}" data-index="${index}">✕</button>
    </div>
  `;
}

function renderDailyTotals() {
  const totals = getMealTotals(currentActivity);
  return `
    <div class="log-total-item"><div class="log-total-value" style="color:var(--accent-nutrition)">${totals.calories}</div><div class="log-total-label">Calories</div></div>
    <div class="log-total-item"><div class="log-total-value" style="color:var(--accent-running)">${totals.protein}g</div><div class="log-total-label">Protein</div></div>
    <div class="log-total-item"><div class="log-total-value" style="color:var(--accent-walking)">${totals.carbs}g</div><div class="log-total-label">Carbs</div></div>
    <div class="log-total-item"><div class="log-total-value" style="color:#fb923c">${totals.fat}g</div><div class="log-total-label">Fat</div></div>
  `;
}

function updateDailyTotals() {
  const el = document.getElementById('daily-totals');
  if (el) el.innerHTML = renderDailyTotals();
}

function bindEvents(activities) {
  // Date change
  document.getElementById('log-date').onchange = (e) => {
    currentDate = e.target.value;
    currentActivity = getActivityByDate(currentDate) || createEmptyActivity(currentDate);
    renderLog(document.getElementById('page-container'));
  };

  // Sliders
  const sliderMap = {
    gym: { key: 'gymHours', unit: 'h', parse: parseFloat },
    run: { key: 'runningMins', unit: 'm', parse: parseInt },
    walk: { key: 'walkingMins', unit: 'm', parse: parseInt },
    sleep: { key: 'sleepHours', unit: 'h', parse: parseFloat },
    water: { key: 'waterLitres', unit: 'L', parse: parseFloat },
  };

  Object.entries(sliderMap).forEach(([id, cfg]) => {
    const slider = document.getElementById(`${id}-slider`);
    const valEl = document.getElementById(`${id}-value`);
    if (slider) {
      slider.oninput = () => {
        valEl.textContent = slider.value + cfg.unit;
        currentActivity[cfg.key] = cfg.parse(slider.value);
      };
    }
  });

  // Quick buttons
  document.querySelectorAll('.log-quick-btn').forEach(btn => {
    btn.onclick = () => {
      const target = btn.dataset.target;
      const val = parseFloat(btn.dataset.val);
      const cfg = sliderMap[target];
      const slider = document.getElementById(`${target}-slider`);
      const valEl = document.getElementById(`${target}-value`);
      if (slider && cfg) {
        slider.value = val;
        valEl.textContent = val + cfg.unit;
        currentActivity[cfg.key] = cfg.parse(val);
      }
    };
  });

  // Meal search
  ['breakfast', 'lunch', 'dinner', 'snacks'].forEach(meal => {
    const input = document.getElementById(`meal-search-${meal}`);
    const btn = document.getElementById(`meal-search-btn-${meal}`);
    const results = document.getElementById(`meal-results-${meal}`);

    async function doSearch() {
      const q = input.value.trim();
      if (!q) return;
      results.style.display = 'grid';
      results.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:var(--text-tertiary);font-size:var(--fs-xs);padding:8px">Searching...</div>';
      try {
        const profile = getProfile();
        const foods = await searchFoods(q, profile);
        if (!foods.length) { results.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:var(--text-tertiary);font-size:var(--fs-xs);padding:8px">No results</div>'; return; }
        results.innerHTML = foods.map(f => `
          <div class="log-meal-result" data-food='${JSON.stringify(f).replace(/'/g, "&#39;")}'>
            <div class="log-meal-result-name">${f.name}</div>
            <div class="log-meal-result-info">${f.serving} · P:${f.protein}g · ${f.calories} kcal</div>
          </div>
        `).join('');
        results.querySelectorAll('.log-meal-result').forEach(el => {
          el.onclick = () => {
            const food = JSON.parse(el.dataset.food);
            addFoodToMeal(meal, food);
            results.style.display = 'none';
            input.value = '';
          };
        });
      } catch (err) {
        results.innerHTML = `<div style="grid-column:1/-1;text-align:center;color:var(--accent-danger);font-size:var(--fs-xs);padding:8px">Error: ${err.message}</div>`;
      }
    }

    if (btn) btn.onclick = doSearch;
    if (input) input.onkeydown = (e) => { if (e.key === 'Enter') doSearch(); };
  });

  // Remove food items (delegated)
  document.addEventListener('click', function handler(e) {
    const removeBtn = e.target.closest('.log-meal-item-remove');
    if (removeBtn) {
      const meal = removeBtn.dataset.meal;
      const index = parseInt(removeBtn.dataset.index);
      if (currentActivity.meals && currentActivity.meals[meal]) {
        currentActivity.meals[meal].splice(index, 1);
        refreshMealSection(meal);
        updateDailyTotals();
      }
    }
  });

  // Save
  document.getElementById('save-log').onclick = () => {
    currentActivity.date = currentDate;
    currentActivity.notes = document.getElementById('log-notes').value.trim();
    currentActivity.updatedAt = new Date().toISOString();
    saveActivity(currentActivity);
    showToast('Activity saved! 💪', 'success');
    renderHistoryList(getActivities());
  };
}

function addFoodToMeal(mealKey, food) {
  if (!currentActivity.meals) currentActivity.meals = { breakfast: [], lunch: [], dinner: [], snacks: [] };
  if (!currentActivity.meals[mealKey]) currentActivity.meals[mealKey] = [];
  currentActivity.meals[mealKey].push(food);
  refreshMealSection(mealKey);
  updateDailyTotals();
  showToast(`${food.name} added to ${mealKey}`, 'success', 1500);
}

function refreshMealSection(mealKey) {
  const items = currentActivity.meals?.[mealKey] || [];
  const itemsEl = document.getElementById(`meal-items-${mealKey}`);
  const totalEl = document.getElementById(`meal-total-${mealKey}`);
  if (itemsEl) {
    itemsEl.innerHTML = items.length
      ? items.map((f, i) => renderMealItem(mealKey, f, i)).join('')
      : '<div class="log-meal-empty">No items added</div>';
  }
  if (totalEl) {
    totalEl.textContent = `${items.reduce((s,f) => s + (f.calories||0), 0)} kcal · ${items.length} items`;
  }
}

function renderHistoryList(activities) {
  const list = document.getElementById('history-list');
  const recent = activities.slice(0, 10);
  if (!recent.length) {
    list.innerHTML = '<div class="empty-state"><div class="empty-state-icon">📝</div><div class="empty-state-title">No entries yet</div><div class="empty-state-text">Start logging above</div></div>';
    return;
  }
  list.innerHTML = recent.map(a => {
    const mt = getMealTotals(a);
    return `
    <div class="log-entry">
      <div class="log-entry-date">${getRelativeDay(a.date)}</div>
      <div class="log-entry-activities">
        ${a.gymHours ? `<div class="log-entry-activity"><span class="dot dot-gym"></span>${a.gymHours}h gym</div>` : ''}
        ${a.runningMins ? `<div class="log-entry-activity"><span class="dot dot-run"></span>${a.runningMins}m run</div>` : ''}
        ${a.walkingMins ? `<div class="log-entry-activity"><span class="dot dot-walk"></span>${a.walkingMins}m walk</div>` : ''}
        ${a.sleepHours ? `<div class="log-entry-activity"><span class="dot dot-sleep"></span>${a.sleepHours}h sleep</div>` : ''}
        ${a.waterLitres ? `<div class="log-entry-activity"><span class="dot dot-water"></span>${a.waterLitres}L water</div>` : ''}
        ${mt.calories ? `<div class="log-entry-activity"><span class="dot dot-food"></span>${mt.calories} kcal</div>` : ''}
      </div>
      <div class="log-entry-actions">
        <button class="log-entry-btn delete" data-date="${a.date}">🗑️</button>
      </div>
    </div>
  `}).join('');

  list.querySelectorAll('.delete').forEach(btn => {
    btn.onclick = () => {
      showModal('Delete Entry', `Delete activity for ${formatDate(btn.dataset.date)}?`, [
        { label: 'Cancel', class: 'btn-secondary' },
        { label: 'Delete', class: 'btn-danger', onClick: () => {
          deleteActivity(btn.dataset.date);
          showToast('Entry deleted', 'info');
          renderHistoryList(getActivities());
        }}
      ]);
    };
  });
}
