// modal.js — Reusable modal component

export function showModal(title, body, actions = []) {
  const overlay = document.getElementById('modal-overlay');
  overlay.innerHTML = '';
  overlay.classList.add('active');

  const modal = document.createElement('div');
  modal.className = 'modal';
  modal.innerHTML = `
    <div class="modal-title">${title}</div>
    <div class="modal-body">${body}</div>
    <div class="modal-actions" id="modal-actions"></div>
  `;

  const actionsEl = modal.querySelector('#modal-actions');
  actions.forEach(action => {
    const btn = document.createElement('button');
    btn.className = `btn ${action.class || 'btn-secondary'}`;
    btn.textContent = action.label;
    btn.onclick = () => { action.onClick?.(); hideModal(); };
    actionsEl.appendChild(btn);
  });

  overlay.appendChild(modal);
  overlay.onclick = (e) => { if (e.target === overlay) hideModal(); };
}

export function hideModal() {
  const overlay = document.getElementById('modal-overlay');
  overlay.classList.remove('active');
  overlay.innerHTML = '';
}
