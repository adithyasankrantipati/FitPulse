// reports.js — Weekly & Monthly progress reports
import Chart from 'chart.js/auto';
import { getActivities, getProfile, getMealTotals } from '../utils/storage.js';
import { getLast7Days, getLast30Days, formatDateShort, formatDuration } from '../utils/dateUtils.js';
import { calculateActivityCalories } from '../utils/nutritionEngine.js';

let actChart = null, calChart = null;

export function renderReports(container) {
  const activities = getActivities();
  const profile = getProfile();

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Reports</h1>
      <p class="page-subtitle">Track your weekly and monthly progress</p>
    </div>

    <div class="reports-tabs">
      <button class="reports-tab active" data-range="7" id="rtab-7">This Week</button>
      <button class="reports-tab" data-range="30" id="rtab-30">This Month</button>
    </div>

    <div id="reports-content"></div>
  `;

  renderReportContent(7, activities, profile);

  document.getElementById('rtab-7').onclick = () => switchReportTab(7, activities, profile);
  document.getElementById('rtab-30').onclick = () => switchReportTab(30, activities, profile);
}

function switchReportTab(range, activities, profile) {
  document.querySelectorAll('.reports-tab').forEach(t => t.classList.remove('active'));
  document.querySelector(`[data-range="${range}"]`).classList.add('active');
  renderReportContent(range, activities, profile);
}

function renderReportContent(range, activities, profile) {
  const contentEl = document.getElementById('reports-content');
  const days = range === 7 ? getLast7Days() : getLast30Days();
  const rangeActivities = activities.filter(a => days.includes(a.date));

  // Compute averages
  const daysWithData = rangeActivities.length || 1;
  const totalGym = rangeActivities.reduce((s, a) => s + (a.gymHours || 0), 0);
  const totalRun = rangeActivities.reduce((s, a) => s + (a.runningMins || 0), 0);
  const totalWalk = rangeActivities.reduce((s, a) => s + (a.walkingMins || 0), 0);
  const totalSleep = rangeActivities.reduce((s, a) => s + (a.sleepHours || 0), 0);
  const totalWater = rangeActivities.reduce((s, a) => s + (a.waterLitres || 0), 0);
  const totalCalsIn = rangeActivities.reduce((s, a) => s + getMealTotals(a).calories, 0);
  const totalProtein = rangeActivities.reduce((s, a) => s + getMealTotals(a).protein, 0);
  const totalCalsBurned = rangeActivities.reduce((s, a) => s + calculateActivityCalories(profile, a), 0);
  const activeDays = rangeActivities.filter(a => (a.gymHours || 0) > 0 || (a.runningMins || 0) > 0 || (a.walkingMins || 0) > 0).length;
  const consistency = Math.round((activeDays / days.length) * 100);

  const avgGym = (totalGym / daysWithData).toFixed(1);
  const avgRun = Math.round(totalRun / daysWithData);
  const avgWalk = Math.round(totalWalk / daysWithData);
  const avgSleep = (totalSleep / daysWithData).toFixed(1);
  const avgWater = (totalWater / daysWithData).toFixed(1);
  const avgCals = Math.round(totalCalsIn / daysWithData);
  const avgProtein = Math.round(totalProtein / daysWithData);

  const periodLabel = range === 7 ? 'week' : 'month';

  contentEl.innerHTML = `
    <!-- Summary Stats -->
    <div class="reports-summary">
      <div class="report-stat-card">
        <div class="report-stat-value" style="color:var(--accent-gym)">${totalGym.toFixed(1)}h</div>
        <div class="report-stat-label">Total Gym</div>
        <div class="report-stat-change">Avg ${avgGym}h/day</div>
      </div>
      <div class="report-stat-card">
        <div class="report-stat-value" style="color:var(--accent-running)">${totalRun}m</div>
        <div class="report-stat-label">Total Running</div>
        <div class="report-stat-change">Avg ${avgRun}m/day</div>
      </div>
      <div class="report-stat-card">
        <div class="report-stat-value" style="color:var(--accent-nutrition)">${avgCals}</div>
        <div class="report-stat-label">Avg Cal/Day</div>
        <div class="report-stat-change">P: ${avgProtein}g/day avg</div>
      </div>
      <div class="report-stat-card">
        <div class="report-stat-value text-gradient">${consistency}%</div>
        <div class="report-stat-label">Consistency</div>
        <div class="report-stat-change">${activeDays}/${days.length} active days</div>
      </div>
    </div>

    <!-- Charts -->
    <div class="reports-charts">
      <div class="report-chart-card">
        <div class="report-chart-title">Activity Minutes / Day</div>
        <div class="report-chart-container"><canvas id="report-act-chart"></canvas></div>
      </div>
      <div class="report-chart-card">
        <div class="report-chart-title">Calorie Intake vs Burned</div>
        <div class="report-chart-container"><canvas id="report-cal-chart"></canvas></div>
      </div>
    </div>

    <!-- Consistency -->
    <div class="reports-consistency">
      <div class="report-chart-title">This ${range === 7 ? 'Week' : 'Month'}'s Consistency</div>
      <div class="consistency-grid" id="consistency-grid"></div>
    </div>

    <!-- Averages -->
    <div class="reports-averages">
      <div class="report-chart-title">Daily Averages</div>
      <div class="averages-grid">
        <div class="avg-item"><div class="avg-item-value" style="color:#818cf8">${avgSleep}h</div><div class="avg-item-label">Avg Sleep</div></div>
        <div class="avg-item"><div class="avg-item-value" style="color:#38bdf8">${avgWater}L</div><div class="avg-item-label">Avg Water</div></div>
        <div class="avg-item"><div class="avg-item-value" style="color:var(--accent-walking)">${avgWalk}m</div><div class="avg-item-label">Avg Walking</div></div>
      </div>
    </div>
  `;

  // Render charts
  renderActivityChart(days, activities);
  renderCalorieChart(days, activities, profile);
  renderConsistencyGrid(days, activities);
}

function renderActivityChart(days, activities) {
  const labels = days.map(d => formatDateShort(d));
  const gymData = days.map(d => { const a = activities.find(x => x.date === d); return a ? (a.gymHours || 0) * 60 : 0; });
  const runData = days.map(d => { const a = activities.find(x => x.date === d); return a ? (a.runningMins || 0) : 0; });
  const walkData = days.map(d => { const a = activities.find(x => x.date === d); return a ? (a.walkingMins || 0) : 0; });

  const ctx = document.getElementById('report-act-chart');
  if (actChart) actChart.destroy();

  actChart = new Chart(ctx, {
    type: 'bar',
    data: {
      labels,
      datasets: [
        { label: 'Gym', data: gymData, backgroundColor: 'rgba(168,85,247,0.6)', borderRadius: 4, borderSkipped: false },
        { label: 'Running', data: runData, backgroundColor: 'rgba(34,211,238,0.6)', borderRadius: 4, borderSkipped: false },
        { label: 'Walking', data: walkData, backgroundColor: 'rgba(52,211,153,0.6)', borderRadius: 4, borderSkipped: false },
      ]
    },
    options: chartOptions(true, v => v + 'm')
  });
}

function renderCalorieChart(days, activities, profile) {
  const labels = days.map(d => formatDateShort(d));
  const intakeData = days.map(d => { const a = activities.find(x => x.date === d); return a ? getMealTotals(a).calories : 0; });
  const burnedData = days.map(d => { const a = activities.find(x => x.date === d); return a ? calculateActivityCalories(profile, a) : 0; });

  const ctx = document.getElementById('report-cal-chart');
  if (calChart) calChart.destroy();

  calChart = new Chart(ctx, {
    type: 'line',
    data: {
      labels,
      datasets: [
        { label: 'Intake', data: intakeData, borderColor: '#34d399', backgroundColor: 'rgba(52,211,153,0.1)', fill: true, tension: 0.4, pointRadius: 3 },
        { label: 'Burned', data: burnedData, borderColor: '#fb923c', backgroundColor: 'rgba(251,146,60,0.1)', fill: true, tension: 0.4, pointRadius: 3 },
      ]
    },
    options: chartOptions(false, v => v)
  });
}

function chartOptions(stacked, tickCb) {
  return {
    responsive: true, maintainAspectRatio: false,
    plugins: {
      legend: { position: 'bottom', labels: { color: '#7a7a9a', padding: 14, usePointStyle: true, pointStyle: 'circle', font: { size: 11, family: 'Inter' } } },
      tooltip: { backgroundColor: 'rgba(16,16,30,0.95)', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, padding: 10, cornerRadius: 8, titleFont: { family: 'Inter' }, bodyFont: { family: 'Inter' } }
    },
    scales: {
      x: { stacked, grid: { display: false }, ticks: { color: '#4a4a6a', font: { size: 9, family: 'Inter' }, maxTicksLimit: 10 } },
      y: { stacked, grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#4a4a6a', font: { size: 10, family: 'Inter' }, callback: tickCb }, border: { display: false } }
    },
    animation: { duration: 800, easing: 'easeOutQuart' }
  };
}

function renderConsistencyGrid(days, activities) {
  const grid = document.getElementById('consistency-grid');
  grid.innerHTML = days.map(d => {
    const a = activities.find(x => x.date === d);
    const active = a && ((a.gymHours || 0) > 0 || (a.runningMins || 0) > 0 || (a.walkingMins || 0) > 0);
    const dow = new Date(d + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'short' });
    const dayNum = d.split('-')[2];
    return `
      <div class="consistency-day">
        <div class="consistency-day-name">${dow}</div>
        <div class="consistency-day-dot ${active ? 'done' : ''}">${active ? '✓' : dayNum}</div>
      </div>
    `;
  }).join('');
}
