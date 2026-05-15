// main.js — App entry point, routing, init (v2: added reports)
import './styles/index.css';
import './styles/components.css';
import './styles/dashboard.css';
import './styles/log.css';
import './styles/nutrition.css';
import './styles/settings.css';
import './styles/reports.css';

import { renderNavbar } from './components/navbar.js';
import { renderDashboard } from './pages/dashboard.js';
import { renderLog } from './pages/log.js';
import { renderRunning } from './pages/running.js';
import { renderReports } from './pages/reports.js';
import { renderNutrition } from './pages/nutrition.js';
import { renderSettings } from './pages/settings.js';

const pages = {
  dashboard: renderDashboard,
  log: renderLog,
  running: renderRunning,
  reports: renderReports,
  nutrition: renderNutrition,
  settings: renderSettings,
};

let currentPage = 'dashboard';

function navigate(page) {
  if (!pages[page]) return;
  currentPage = page;
  window.location.hash = page;

  const container = document.getElementById('page-container');
  container.style.opacity = '0';
  container.style.transform = 'translateY(12px)';

  setTimeout(() => {
    container.innerHTML = '';
    pages[page](container);
    renderNavbar(page, navigate);
    container.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
    container.style.opacity = '1';
    container.style.transform = 'translateY(0)';
  }, 150);
}

function init() {
  const hash = window.location.hash.replace('#', '') || 'dashboard';
  navigate(hash);
  window.addEventListener('hashchange', () => {
    const page = window.location.hash.replace('#', '') || 'dashboard';
    if (page !== currentPage) navigate(page);
  });
}

document.addEventListener('DOMContentLoaded', init);
