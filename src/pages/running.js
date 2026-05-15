// running.js — Runkeeper CSV import & run history
import Chart from 'chart.js/auto';
import { getRunningData, appendRunningData, getProfile } from '../utils/storage.js';
import { parseRunKeeperCSV } from '../utils/csvParser.js';
import { formatDate, formatDuration } from '../utils/dateUtils.js';
import { showToast } from '../components/toast.js';
import { animateCountUp, animateCountUpDecimal } from '../utils/animations.js';

let distChart = null, paceChart = null;

export function renderRunning(container) {
  const runs = getRunningData();
  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Running</h1>
      <p class="page-subtitle">Import your Runkeeper data and track your runs</p>
    </div>

    <div class="upload-zone" id="upload-zone">
      <div class="upload-zone-icon">📂</div>
      <div class="upload-zone-title">Import Runkeeper CSV</div>
      <div class="upload-zone-text">Drag & drop your Runkeeper export CSV here, or click to browse.<br>
        <span style="color:var(--text-tertiary);font-size:var(--fs-xs)">Go to runkeeper.com → Settings → Export Data</span></div>
      <input type="file" id="csv-input" accept=".csv" style="display:none" />
    </div>

    <div id="import-summary-section" style="display:${runs.length ? 'block' : 'none'}">
      <div class="import-summary">
        <div class="import-stat"><div class="import-stat-value" id="rs-total">${runs.length}</div><div class="import-stat-label">Total Runs</div></div>
        <div class="import-stat"><div class="import-stat-value" id="rs-dist">${(runs.reduce((s,r)=>s+r.distance,0)).toFixed(1)}</div><div class="import-stat-label">Total KM</div></div>
        <div class="import-stat"><div class="import-stat-value" id="rs-hours">${(runs.reduce((s,r)=>s+r.durationMins,0)/60).toFixed(1)}</div><div class="import-stat-label">Total Hours</div></div>
        <div class="import-stat"><div class="import-stat-value" id="rs-cals">${runs.reduce((s,r)=>s+r.calories,0)}</div><div class="import-stat-label">Calories Burned</div></div>
      </div>
    </div>

    <div id="run-charts-section" style="display:${runs.length ? 'block' : 'none'}">
      <div class="run-charts">
        <div class="chart-card">
          <div class="chart-card-header"><div class="chart-card-title">Distance Over Time</div></div>
          <div class="chart-container"><canvas id="dist-chart"></canvas></div>
        </div>
        <div class="chart-card">
          <div class="chart-card-header"><div class="chart-card-title">Duration Over Time</div></div>
          <div class="chart-container"><canvas id="pace-chart"></canvas></div>
        </div>
      </div>
    </div>

    <div id="pr-section" style="display:${runs.length ? 'block' : 'none'}">
      <div class="personal-records">
        <div class="section-title">🏆 Personal Records</div>
        <div class="pr-grid" id="pr-grid"></div>
      </div>
    </div>

    <div id="run-history-section" style="display:${runs.length ? 'block' : 'none'};margin-top:var(--space-2xl)">
      <div class="run-history">
        <div class="chart-card-header"><div class="chart-card-title">Run History</div></div>
        <div style="overflow-x:auto">
          <table class="data-table" id="run-table">
            <thead><tr>
              <th>Date</th><th>Distance</th><th>Duration</th><th>Pace</th><th>Calories</th>
            </tr></thead>
            <tbody id="run-tbody"></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  // Upload zone events
  const zone = document.getElementById('upload-zone');
  const input = document.getElementById('csv-input');

  zone.onclick = () => input.click();
  zone.ondragover = (e) => { e.preventDefault(); zone.classList.add('dragover'); };
  zone.ondragleave = () => zone.classList.remove('dragover');
  zone.ondrop = (e) => { e.preventDefault(); zone.classList.remove('dragover'); handleFile(e.dataTransfer.files[0]); };
  input.onchange = (e) => { if (e.target.files[0]) handleFile(e.target.files[0]); };

  if (runs.length) {
    renderRunData(runs);
  }
}

async function handleFile(file) {
  if (!file || !file.name.endsWith('.csv')) {
    showToast('Please upload a CSV file', 'error');
    return;
  }
  try {
    showToast('Parsing CSV...', 'info');
    const result = await parseRunKeeperCSV(file);
    if (!result.runs.length) {
      showToast('No running activities found in CSV', 'error');
      return;
    }
    const merged = appendRunningData(result.runs);
    showToast(`Imported ${result.totalRuns} runs (${result.totalDistance} km) ✨`, 'success');

    document.getElementById('import-summary-section').style.display = 'block';
    document.getElementById('run-charts-section').style.display = 'block';
    document.getElementById('pr-section').style.display = 'block';
    document.getElementById('run-history-section').style.display = 'block';

    renderRunData(merged);
  } catch (err) {
    showToast('Error parsing CSV: ' + err.message, 'error');
  }
}

function renderRunData(runs) {
  // Stats
  document.getElementById('rs-total').textContent = runs.length;
  document.getElementById('rs-dist').textContent = runs.reduce((s,r)=>s+r.distance,0).toFixed(1);
  document.getElementById('rs-hours').textContent = (runs.reduce((s,r)=>s+r.durationMins,0)/60).toFixed(1);
  document.getElementById('rs-cals').textContent = runs.reduce((s,r)=>s+r.calories,0);

  // Table
  const tbody = document.getElementById('run-tbody');
  tbody.innerHTML = runs.slice(0, 50).map(r => `
    <tr>
      <td>${formatDate(r.date)}</td>
      <td style="color:var(--accent-running)">${r.distance} km</td>
      <td>${r.duration || formatDuration(r.durationMins)}</td>
      <td>${r.pace || '—'}</td>
      <td>${r.calories || '—'}</td>
    </tr>
  `).join('');

  // Personal Records
  const prGrid = document.getElementById('pr-grid');
  const longest = [...runs].sort((a,b)=>b.distance-a.distance)[0];
  const longestDur = [...runs].sort((a,b)=>b.durationMins-a.durationMins)[0];
  const mostCals = [...runs].sort((a,b)=>b.calories-a.calories)[0];

  prGrid.innerHTML = `
    <div class="pr-card"><div class="pr-card-icon">📏</div><div class="pr-card-value">${longest?.distance || 0} km</div><div class="pr-card-label">Longest Run</div></div>
    <div class="pr-card"><div class="pr-card-icon">⏱️</div><div class="pr-card-value">${longestDur?.duration || '—'}</div><div class="pr-card-label">Longest Duration</div></div>
    <div class="pr-card"><div class="pr-card-icon">🔥</div><div class="pr-card-value">${mostCals?.calories || 0}</div><div class="pr-card-label">Most Calories</div></div>
  `;

  // Charts
  renderRunCharts(runs);
}

function renderRunCharts(runs) {
  const sorted = [...runs].sort((a,b) => a.date.localeCompare(b.date)).slice(-30);
  const labels = sorted.map(r => formatDate(r.date).replace(/\d{4}/, '').trim());
  const distData = sorted.map(r => r.distance);
  const durData = sorted.map(r => r.durationMins);

  const ctx1 = document.getElementById('dist-chart');
  const ctx2 = document.getElementById('pace-chart');
  if (distChart) distChart.destroy();
  if (paceChart) paceChart.destroy();

  const chartOpts = {
    responsive: true, maintainAspectRatio: false,
    plugins: { legend: { display: false }, tooltip: { backgroundColor: 'rgba(16,16,30,0.95)', borderColor: 'rgba(255,255,255,0.1)', borderWidth: 1, padding: 10, cornerRadius: 8, titleFont: { family: 'Inter' }, bodyFont: { family: 'Inter' } } },
    scales: { x: { grid: { display: false }, ticks: { color: '#4a4a6a', font: { size: 9, family: 'Inter' }, maxTicksLimit: 8 } }, y: { grid: { color: 'rgba(255,255,255,0.03)' }, ticks: { color: '#4a4a6a', font: { size: 10, family: 'Inter' } }, border: { display: false } } },
    animation: { duration: 800 }
  };

  distChart = new Chart(ctx1, { type: 'line', data: { labels, datasets: [{ data: distData, borderColor: '#22d3ee', backgroundColor: 'rgba(34,211,238,0.1)', fill: true, tension: 0.4, pointRadius: 2, pointHoverRadius: 5 }] }, options: chartOpts });
  paceChart = new Chart(ctx2, { type: 'line', data: { labels, datasets: [{ data: durData, borderColor: '#a855f7', backgroundColor: 'rgba(168,85,247,0.1)', fill: true, tension: 0.4, pointRadius: 2, pointHoverRadius: 5 }] }, options: chartOpts });
}
