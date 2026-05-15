// settings.js — v2: User profile with recomp goal configuration
import { getProfile, saveProfile, exportAllData, importAllData, clearAllData } from '../utils/storage.js';
import { showToast } from '../components/toast.js';
import { showModal } from '../components/modal.js';

export function renderSettings(container) {
  const profile = getProfile();

  container.innerHTML = `
    <div class="page-header">
      <h1 class="page-title">Settings</h1>
      <p class="page-subtitle">Manage your profile, goals, and app preferences</p>
    </div>

    <div class="settings-section">
      <div class="settings-section-title">👤 Body Profile</div>
      <div class="settings-form">
        <div class="input-group">
          <label class="input-label">Weight (kg)</label>
          <input type="number" class="input" id="s-weight" value="${profile.weight}" min="30" max="200" step="0.1" />
        </div>
        <div class="input-group">
          <label class="input-label">Height (cm)</label>
          <input type="number" class="input" id="s-height" value="${profile.height}" min="100" max="250" />
        </div>
        <div class="input-group">
          <label class="input-label">Age</label>
          <input type="number" class="input" id="s-age" value="${profile.age}" min="10" max="100" />
        </div>
        <div class="input-group">
          <label class="input-label">Gender</label>
          <select class="input" id="s-gender">
            <option value="male" ${profile.gender==='male'?'selected':''}>Male</option>
            <option value="female" ${profile.gender==='female'?'selected':''}>Female</option>
          </select>
        </div>
      </div>
    </div>

    <div class="settings-section" style="border: 1px solid rgba(168,85,247,0.15); background: linear-gradient(135deg, rgba(168,85,247,0.03), rgba(34,211,238,0.03))">
      <div class="settings-section-title">🎯 Body Recomposition Goal</div>
      <p style="font-size:var(--fs-sm);color:var(--text-secondary);margin-bottom:var(--space-lg)">
        Set your muscle gain and fat loss targets with a timeline.
      </p>
      <div class="settings-form">
        <div class="input-group">
          <label class="input-label">Current Lean Mass (kg)</label>
          <input type="number" class="input" id="s-lean-current" value="${profile.currentLeanMass || 31.8}" step="0.1" />
        </div>
        <div class="input-group">
          <label class="input-label">Target Lean Mass (kg)</label>
          <input type="number" class="input" id="s-lean-target" value="${profile.targetLeanMass || 34}" step="0.1" />
        </div>
        <div class="input-group">
          <label class="input-label">Current Body Fat (%)</label>
          <input type="number" class="input" id="s-fat-current" value="${profile.currentBodyFat || 24.3}" step="0.1" />
        </div>
        <div class="input-group">
          <label class="input-label">Target Body Fat (%)</label>
          <input type="number" class="input" id="s-fat-target" value="${profile.targetBodyFat || 18}" step="0.1" />
        </div>
        <div class="input-group">
          <label class="input-label">Goal Start Date</label>
          <input type="date" class="input" id="s-goal-start" value="${profile.goalStartDate || ''}" />
        </div>
        <div class="input-group">
          <label class="input-label">Goal End Date</label>
          <input type="date" class="input" id="s-goal-end" value="${profile.goalEndDate || ''}" />
        </div>
      </div>
      <div class="settings-actions">
        <button class="btn btn-primary" id="save-profile">💾 Save All Settings</button>
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-section-title">🔑 Edamam API (Food Search)</div>
      <p style="font-size:var(--fs-sm);color:var(--text-secondary);margin-bottom:var(--space-lg)">
        Add your free Edamam API keys for broader food search.
        <a href="https://developer.edamam.com/edamam-nutrition-api" target="_blank" style="color:var(--accent-running)">Get keys →</a>
      </p>
      <div class="settings-form">
        <div class="input-group">
          <label class="input-label">Application ID</label>
          <input type="text" class="input" id="s-edamam-id" value="${profile.edamamAppId || ''}" placeholder="Your Edamam App ID" />
        </div>
        <div class="input-group">
          <label class="input-label">Application Key</label>
          <input type="text" class="input" id="s-edamam-key" value="${profile.edamamAppKey || ''}" placeholder="Your Edamam App Key" />
        </div>
      </div>
    </div>

    <div class="settings-section">
      <div class="settings-section-title">💾 Data Management</div>
      <div class="settings-data-actions">
        <button class="btn btn-secondary settings-data-btn" id="export-data">📥 Export All Data</button>
        <button class="btn btn-secondary settings-data-btn" id="import-data">📤 Import Backup</button>
      </div>
      <input type="file" id="import-file" accept=".json" style="display:none" />
    </div>

    <div class="settings-section danger-zone">
      <div class="settings-section-title">⚠️ Danger Zone</div>
      <p style="font-size:var(--fs-sm);color:var(--text-secondary);margin-bottom:var(--space-lg)">
        Permanently delete all data. This cannot be undone.
      </p>
      <button class="btn btn-danger" id="clear-data">🗑️ Clear All Data</button>
    </div>
  `;

  // Save all
  document.getElementById('save-profile').onclick = () => {
    const updated = {
      weight: parseFloat(document.getElementById('s-weight').value) || 70,
      height: parseFloat(document.getElementById('s-height').value) || 170,
      age: parseInt(document.getElementById('s-age').value) || 28,
      gender: document.getElementById('s-gender').value,
      currentLeanMass: parseFloat(document.getElementById('s-lean-current').value) || 31.8,
      targetLeanMass: parseFloat(document.getElementById('s-lean-target').value) || 34,
      currentBodyFat: parseFloat(document.getElementById('s-fat-current').value) || 24.3,
      targetBodyFat: parseFloat(document.getElementById('s-fat-target').value) || 18,
      goalStartDate: document.getElementById('s-goal-start').value,
      goalEndDate: document.getElementById('s-goal-end').value,
      edamamAppId: document.getElementById('s-edamam-id').value.trim(),
      edamamAppKey: document.getElementById('s-edamam-key').value.trim(),
    };
    saveProfile(updated);
    showToast('Settings saved! 🎉', 'success');
  };

  // Export
  document.getElementById('export-data').onclick = () => {
    const json = exportAllData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `fitpulse-backup-${new Date().toISOString().split('T')[0]}.json`;
    a.click(); URL.revokeObjectURL(url);
    showToast('Data exported! 📥', 'success');
  };

  // Import
  document.getElementById('import-data').onclick = () => document.getElementById('import-file').click();
  document.getElementById('import-file').onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        importAllData(ev.target.result);
        showToast('Data imported! 🎉', 'success');
        setTimeout(() => window.location.reload(), 1000);
      } catch (err) {
        showToast('Import failed: ' + err.message, 'error');
      }
    };
    reader.readAsText(file);
  };

  // Clear
  document.getElementById('clear-data').onclick = () => {
    showModal('Clear All Data', 'This will permanently delete all your activities, running data, and profile settings. This cannot be undone.', [
      { label: 'Cancel', class: 'btn-secondary' },
      { label: 'Delete Everything', class: 'btn-danger', onClick: () => {
        clearAllData();
        showToast('All data cleared', 'info');
        setTimeout(() => window.location.reload(), 1000);
      }}
    ]);
  };
}
