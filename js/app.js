/* =========================================================
   MessMate2.0 — Main App Controller, Custom Tabs & Helpers
   ========================================================= */

window.MM = window.MM || {};

MM.activeTab = 'mess';

MM.applyTheme = function() {
  const theme = (MM.state && MM.state.settings && MM.state.settings.theme) || 'night';
  document.documentElement.setAttribute('data-theme', theme);
  const icon = document.getElementById('theme-icon');
  if (icon) icon.textContent = theme === 'day' ? '🌙' : '☀️';
};

MM.toggleTheme = function() {
  MM.state.settings.theme = MM.state.settings.theme === 'day' ? 'night' : 'day';
  MM.applyTheme();
  MM.saveState();
};

MM.toast = function(message, isError = false) {
  const wrap = document.getElementById('toast-container');
  if (!wrap) return;
  const el = document.createElement('div');
  el.className = 'toast' + (isError ? ' error' : '');
  el.textContent = message;
  wrap.appendChild(el);
  setTimeout(() => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(-6px)';
    el.style.transition = '0.2s ease';
    setTimeout(() => el.remove(), 220);
  }, 2600);
};

MM.copyText = async function(text, successMsg = 'Copied to clipboard!') {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
    } else {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      ta.remove();
    }
    MM.toast(successMsg);
  } catch (e) {
    MM.toast('Could not copy automatically.', true);
  }
};

MM.openModal = function(innerHTML) {
  const root = document.getElementById('modal-root');
  const box = document.getElementById('modal-container');
  box.innerHTML = innerHTML;
  root.classList.remove('hidden');
  document.body.style.overflow = 'hidden';
  return box;
};

MM.closeModal = function() {
  const root = document.getElementById('modal-root');
  if (root) root.classList.add('hidden');
  document.body.style.overflow = '';
};

MM.renderCustomTab = function(tab, container) {
  const items = MM.state.customTabsData[tab.id] || [];
  container.innerHTML = `
    <div class="section-header" style="margin-top:0;">
      <div>
        <h2>${MM.esc(tab.icon || '🗂️')} ${MM.esc(tab.label)}</h2>
        <p>Custom editable list & notes tab</p>
      </div>
      <button class="btn btn-primary btn-sm" id="ctab-add-btn">+ Add Item</button>
    </div>

    <div class="stat-stack">
      ${items.length === 0 ? `
        <div class="glass-card empty-state">
          No items in <strong>${MM.esc(tab.label)}</strong> yet. Tap <strong>+ Add Item</strong> above.
        </div>
      ` : items.map((it, idx) => `
        <div class="glass-card" style="padding:13px 15px;">
          <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
            <label class="checklist-item ${it.done ? 'done' : ''}" style="flex:1;">
              <input type="checkbox" data-ct-done="${idx}" ${it.done ? 'checked' : ''} />
              <div>
                <strong>${MM.esc(it.title)}</strong>
                ${it.text ? `<div class="muted small" style="white-space:pre-wrap;margin-top:2px;">${MM.esc(it.text)}</div>` : ''}
              </div>
            </label>
            <div style="display:flex;gap:4px;">
              <button class="icon-btn" data-ct-edit="${idx}">✏️</button>
              <button class="icon-btn text-danger" data-ct-del="${idx}">🗑️</button>
            </div>
          </div>
        </div>
      `).join('')}
    </div>
  `;

  container.querySelector('#ctab-add-btn').onclick = () => {
    const title = prompt('Item title:');
    if (!title || !title.trim()) return;
    const text = prompt('Details / amount / note (optional):') || '';
    if (!MM.state.customTabsData[tab.id]) MM.state.customTabsData[tab.id] = [];
    MM.state.customTabsData[tab.id].push({ id: MM.uid('ci'), title: title.trim(), text: text.trim(), done: false });
    MM.saveState();
  };

  container.querySelectorAll('[data-ct-done]').forEach(inp => {
    inp.onchange = () => {
      items[Number(inp.dataset.ctDone)].done = inp.checked;
      MM.saveState();
    };
  });
  container.querySelectorAll('[data-ct-edit]').forEach(btn => {
    btn.onclick = () => {
      const i = Number(btn.dataset.ctEdit);
      const t = prompt('Edit title:', items[i].title);
      if (t === null || !t.trim()) return;
      const d = prompt('Edit details:', items[i].text || '');
      items[i].title = t.trim();
      if (d !== null) items[i].text = d.trim();
      MM.saveState();
    };
  });
  container.querySelectorAll('[data-ct-del]').forEach(btn => {
    btn.onclick = () => {
      items.splice(Number(btn.dataset.ctDel), 1);
      MM.saveState();
    };
  });
};

MM.renderTopTabs = function() {
  const nav = document.getElementById('top-tabs');
  if (!nav) return;
  const tabs = MM.state.settings.tabs;
  if (!tabs.some(t => t.id === MM.activeTab)) {
    MM.activeTab = tabs[0] ? tabs[0].id : 'mess';
  }
  nav.innerHTML = tabs.map(t => `
    <button class="top-tab-btn ${MM.activeTab === t.id ? 'active' : ''}" data-tab-id="${MM.esc(t.id)}">
      <span>${MM.esc(t.icon || '📄')}</span>
      <span>${MM.esc(t.label)}</span>
    </button>
  `).join('');

  nav.querySelectorAll('[data-tab-id]').forEach(btn => {
    btn.onclick = () => {
      MM.activeTab = btn.dataset.tabId;
      MM.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });
};

MM.render = function() {
  MM.applyTheme();
  MM.renderTopTabs();

  const main = document.getElementById('app-main');
  const bottomNav = document.getElementById('mess-bottom-nav');
  const activeTabObj = MM.state.settings.tabs.find(t => t.id === MM.activeTab) || { id: 'mess', type: 'mess' };

  if (activeTabObj.type === 'mess') {
    bottomNav.classList.remove('hidden');
    bottomNav.querySelectorAll('[data-mess-view]').forEach(b => {
      b.classList.toggle('active', b.dataset.messView === MM.messUI.view);
    });
    MM.messUI.render(main);
  } else {
    bottomNav.classList.add('hidden');
    if (activeTabObj.type === 'personal') {
      MM.personalUI.render(main);
    } else if (activeTabObj.type === 'notes') {
      MM.notesUI.render(main);
    } else if (activeTabObj.type === 'settings') {
      MM.settingsUI.render(main);
    } else {
      MM.renderCustomTab(activeTabObj, main);
    }
  }
};

MM.initPinLock = function() {
  const pin = MM.state.settings.pin;
  const overlay = document.getElementById('pin-overlay');
  if (!pin) {
    overlay.classList.add('hidden');
    return;
  }
  overlay.classList.remove('hidden');
  const inp = document.getElementById('pin-unlock-input');
  const err = document.getElementById('pin-error');
  const btn = document.getElementById('pin-unlock-btn');

  const check = () => {
    if (inp.value.trim() === pin) {
      overlay.classList.add('hidden');
      err.classList.add('hidden');
      inp.value = '';
    } else {
      err.classList.remove('hidden');
      inp.value = '';
      inp.focus();
    }
  };
  btn.onclick = check;
  inp.onkeydown = (e) => { if (e.key === 'Enter') check(); };
  inp.focus();
};

document.addEventListener('DOMContentLoaded', () => {
  MM.loadState();
  MM.applyTheme();
  MM.initPinLock();

  // Header theme button
  document.getElementById('theme-toggle-btn').onclick = () => MM.toggleTheme();

  // Mess Bottom Nav
  document.querySelectorAll('[data-mess-view]').forEach(btn => {
    btn.onclick = () => {
      MM.messUI.view = btn.dataset.messView;
      MM.render();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    };
  });

  // Mess Floating + Button
  document.getElementById('mess-fab-add').onclick = () => {
    MM.messUI.openExpenseModal(null);
  };

  // Close modal on backdrop click
  document.getElementById('modal-root').onclick = (e) => {
    if (e.target.id === 'modal-root') MM.closeModal();
  };

  // Initial Render
  MM.render();

  // Initialize optional Firebase Cloud Sync
  MM.sync.init();
});
