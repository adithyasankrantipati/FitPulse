// navbar.js — Sidebar navigation (v2: added Reports)

const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard', icon: '📊' },
  { id: 'log', label: 'Activity Log', icon: '📝' },
  { id: 'running', label: 'Running', icon: '🏃' },
  { id: 'reports', label: 'Reports', icon: '📈' },
  { id: 'nutrition', label: 'Nutrition', icon: '🥗' },
  { id: 'settings', label: 'Settings', icon: '⚙️' },
];

export function renderNavbar(activePage, onNavigate) {
  const sidebar = document.getElementById('sidebar');
  sidebar.className = 'sidebar';
  sidebar.innerHTML = `
    <div class="sidebar-logo">
      <div class="sidebar-logo-icon">FP</div>
      <div class="sidebar-logo-text"><span>Fit</span>Pulse</div>
    </div>
    <div class="sidebar-nav" id="sidebar-nav"></div>
    <div class="sidebar-footer">
      <div class="sidebar-footer-text">FitPulse v2.0</div>
    </div>
  `;

  const nav = sidebar.querySelector('#sidebar-nav');
  NAV_ITEMS.forEach(item => {
    const link = document.createElement('button');
    link.className = `sidebar-link ${item.id === activePage ? 'active' : ''}`;
    link.id = `nav-${item.id}`;
    link.innerHTML = `
      <span class="sidebar-link-icon">${item.icon}</span>
      <span class="sidebar-link-label">${item.label}</span>
    `;
    link.onclick = () => onNavigate(item.id);
    nav.appendChild(link);
  });
}
