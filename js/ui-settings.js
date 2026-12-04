/* =========================================================
   MessMate2.0 — Settings, Tab Manager, Cloud Sync & Backup
   ========================================================= */

window.MM = window.MM || {};

MM.settingsUI = {
  render(container) {
    const s = MM.state.settings;
    const tabs = s.tabs;
    const messCats = MM.state.mess.categories;
    const user = MM.sync.user;

    container.innerHTML = `
      <div class="section-header" style="margin-top:0;">
        <div>
          <h2>Settings & Backup</h2>
          <p>Customize tabs, theme, cloud sync & JSON backup</p>
        </div>
      </div>

      <!-- 1. Appearance & Currency -->
      <div class="glass-card">
        <div class="remaining-label" style="margin-bottom:8px;">APPEARANCE & GENERAL</div>
        <div class="setting-row">
          <div>
            <strong>Glassmorphic Theme</strong>
            <div class="muted small">Current: ${s.theme === 'day' ? 'Day Mode ☀️' : 'Night Mode 🌙'}</div>
          </div>
          <button class="btn btn-sm btn-soft-accent" id="set-theme-btn">Switch to ${s.theme === 'day' ? 'Night' : 'Day'}</button>
        </div>
        <div class="setting-row">
          <div>
            <strong>Currency Symbol</strong>
            <div class="muted small">Shown across Mess & Personal Finance</div>
          </div>
          <div style="display:flex;gap:6px;">
            <input type="text" id="set-currency-inp" class="input" style="width:82px;text-align:center;" value="${MM.esc(s.currency || 'Rs.')}" />
            <button class="btn btn-sm btn-primary" id="set-currency-btn">Save</button>
          </div>
        </div>
        <div class="setting-row">
          <div>
            <strong>4-Digit App PIN Lock</strong>
            <div class="muted small">${s.pin ? 'Enabled (Protects app on open)' : 'Disabled'}</div>
          </div>
          <button class="btn btn-sm ${s.pin ? 'btn-danger' : ''}" id="set-pin-btn">${s.pin ? 'Change / Remove PIN' : 'Set PIN'}</button>
        </div>
      </div>

      <!-- 2. Rearrange, Rename, Add or Delete Tabs -->
      <div class="glass-card">
        <div class="remaining-label" style="margin-bottom:8px;">REARRANGE & MANAGE TOP TABS</div>
        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <input type="text" id="new-tab-icon" class="input" style="width:54px;text-align:center;" value="🗂️" />
          <input type="text" id="new-tab-name" class="input" placeholder="Add custom tab (e.g. Bills, Duty)" />
          <button class="btn btn-primary btn-sm" id="add-custom-tab-btn">+ Add</button>
        </div>
        <div>
          ${tabs.map((t, idx) => `
            <div class="setting-row">
              <div>
                <strong>${MM.esc(t.icon || '📄')} ${MM.esc(t.label)}</strong>
                <div class="muted small">${t.type === 'custom' ? 'Custom Tab' : 'Built-in Tab'}</div>
              </div>
              <div style="display:flex;gap:4px;">
                <button class="icon-btn" data-tab-up="${idx}" ${idx === 0 ? 'disabled' : ''} title="Move Left / Up">↑</button>
                <button class="icon-btn" data-tab-down="${idx}" ${idx === tabs.length - 1 ? 'disabled' : ''} title="Move Right / Down">↓</button>
                <button class="icon-btn" data-tab-rename="${t.id}" title="Rename Tab">✏️</button>
                ${t.type === 'custom' ? `<button class="icon-btn text-danger" data-tab-del="${t.id}" title="Delete Custom Tab">🗑️</button>` : ''}
              </div>
            </div>
          `).join('')}
        </div>
      </div>

      <!-- 3. 8-Friends Mess Categories Manager -->
      <div class="glass-card">
        <div class="remaining-label" style="margin-bottom:8px;">8-FRIENDS MESS CATEGORIES</div>
        <div style="display:flex;gap:6px;margin-bottom:10px;">
          <input type="text" id="new-mcat-inp" class="input" placeholder="Add category (e.g. Eggs, Tea, Gas)" />
          <button class="btn btn-primary btn-sm" id="add-mcat-btn">+ Add</button>
        </div>
        <div class="chip-row">
          ${messCats.map(c => `
            <span class="sub-tab-pill">${MM.esc(c)} <button class="inline-edit-btn text-danger" data-del-mcat="${MM.esc(c)}">✕</button></span>
          `).join('')}
        </div>
      </div>

      <!-- 4. Per-Gmail Online Cloud Sync (Zero-Config Built-In) -->
      <div class="glass-card">
        <div class="remaining-label" style="margin-bottom:8px;">ONLINE CLOUD SYNC (PER-GMAIL PRIVATE)</div>
        <p class="muted small" style="margin-top:0;">
          Sign in directly with your Gmail — no API keys or JSON setup needed. Each Gmail gets its own completely isolated private cloud storage, and existing cloud data is always loaded first so records are never wiped.
        </p>

        ${user ? `
          <div class="split-box" style="margin-bottom:10px;">
            <div class="wallet-row">
              <span>Signed in as:</span>
              <strong class="text-accent">${MM.esc(user.email)}</strong>
            </div>
            <div class="wallet-row">
              <span>Status:</span>
              <span>${MM.esc(MM.sync.statusText)}</span>
            </div>
          </div>
          <div class="chip-row">
            <button class="btn btn-sm btn-soft-accent" id="sync-push-btn">⬆️ Sync Now</button>
            <button class="btn btn-sm btn-soft-blue" id="sync-pull-btn">⬇️ Pull Latest</button>
            <button class="btn btn-sm btn-danger" id="sync-signout-btn">Sign Out</button>
          </div>
        ` : `
          <div class="chip-row">
            <button class="btn btn-primary btn-sm" id="sync-signin-btn">🔐 Sign in with Google</button>
            <span class="badge badge-accent">Ready • No JSON Required</span>
          </div>
        `}
      </div>

      <!-- 5. JSON Backup Export & Import -->
      <div class="glass-card">
        <div class="remaining-label" style="margin-bottom:8px;">JSON BACKUP & RESTORE</div>
        <div class="chip-row">
          <button class="btn btn-soft-accent btn-sm" id="backup-export-btn">⬇️ Export JSON Backup</button>
          <button class="btn btn-soft-blue btn-sm" id="backup-import-btn">⬆️ Import JSON Backup</button>
          <input type="file" id="backup-file-input" accept=".json,application/json" class="hidden" />
        </div>
      </div>

      <!-- 6. Quick Copy (Separate) -->
      <div class="glass-card">
        <div class="remaining-label" style="margin-bottom:8px;">QUICK COPY REPORTS (SEPARATE)</div>
        <div class="chip-row">
          <button class="btn btn-sm btn-soft-accent" id="set-copy-mess">📤 Copy 8-Friends Mess Status</button>
          <button class="btn btn-sm btn-soft-blue" id="set-copy-personal">📤 Copy Personal Finance Summary</button>
        </div>
      </div>

      <!-- 7. Reset Options -->
      <div class="glass-card">
        <div class="remaining-label" style="margin-bottom:8px;">DANGER ZONE</div>
        <div class="chip-row">
          <button class="btn btn-danger btn-sm" id="reset-mess-btn">Reset Mess Only</button>
          <button class="btn btn-danger btn-sm" id="reset-personal-btn">Reset Personal Only</button>
          <button class="btn btn-danger btn-sm" id="reset-all-btn">Factory Reset All</button>
        </div>
      </div>
    `;

    // Bindings
    container.querySelector('#set-theme-btn').onclick = () => MM.toggleTheme();

    container.querySelector('#set-currency-btn').onclick = () => {
      const val = container.querySelector('#set-currency-inp').value.trim() || 'Rs.';
      MM.state.settings.currency = val;
      MM.saveState();
      MM.toast(`Currency updated to "${val}"`);
    };

    container.querySelector('#set-pin-btn').onclick = () => {
      const current = MM.state.settings.pin;
      if (current) {
        const action = prompt('Enter a new 4-digit PIN, or leave blank and click OK to REMOVE PIN lock:');
        if (action === null) return;
        if (action.trim() === '') {
          MM.state.settings.pin = '';
          MM.saveState();
          MM.toast('PIN lock removed.');
        } else if (/^\d{4}$/.test(action.trim())) {
          MM.state.settings.pin = action.trim();
          MM.saveState();
          MM.toast('PIN lock updated!');
        } else {
          MM.toast('PIN must be exactly 4 digits.', true);
        }
      } else {
        const pin = prompt('Set a 4-digit numeric PIN:');
        if (pin === null) return;
        if (/^\d{4}$/.test(pin.trim())) {
          MM.state.settings.pin = pin.trim();
          MM.saveState();
          MM.toast('4-digit PIN lock enabled!');
        } else {
          MM.toast('PIN must be exactly 4 digits.', true);
        }
      }
    };

    // Tab Manager
    container.querySelector('#add-custom-tab-btn').onclick = () => {
      const label = container.querySelector('#new-tab-name').value.trim();
      const icon = container.querySelector('#new-tab-icon').value.trim() || '🗂️';
      if (!label) return MM.toast('Enter a tab name.', true);
      const id = MM.uid('tab');
      MM.state.settings.tabs.push({ id, label, icon, type: 'custom' });
      MM.state.customTabsData[id] = [];
      MM.saveState();
      MM.toast(`Tab "${label}" added!`);
    };

    container.querySelectorAll('[data-tab-up]').forEach(btn => {
      btn.onclick = () => {
        const i = Number(btn.dataset.tabUp);
        if (i > 0) {
          const arr = MM.state.settings.tabs;
          [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
          MM.saveState();
        }
      };
    });
    container.querySelectorAll('[data-tab-down]').forEach(btn => {
      btn.onclick = () => {
        const i = Number(btn.dataset.tabDown);
        const arr = MM.state.settings.tabs;
        if (i < arr.length - 1) {
          [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
          MM.saveState();
        }
      };
    });
    container.querySelectorAll('[data-tab-rename]').forEach(btn => {
      btn.onclick = () => {
        const tab = MM.state.settings.tabs.find(t => t.id === btn.dataset.tabRename);
        if (!tab) return;
        const name = prompt('Rename tab:', tab.label);
        if (name && name.trim()) {
          tab.label = name.trim();
          MM.saveState();
          MM.toast('Tab renamed!');
        }
      };
    });
    container.querySelectorAll('[data-tab-del]').forEach(btn => {
      btn.onclick = () => {
        const id = btn.dataset.tabDel;
        if (!confirm('Delete this custom tab and its items?')) return;
        MM.state.settings.tabs = MM.state.settings.tabs.filter(t => t.id !== id);
        delete MM.state.customTabsData[id];
        if (MM.activeTab === id) MM.activeTab = 'mess';
        MM.saveState();
        MM.toast('Custom tab deleted.');
      };
    });

    // Mess Categories
    container.querySelector('#add-mcat-btn').onclick = () => {
      const val = container.querySelector('#new-mcat-inp').value.trim();
      if (!val) return MM.toast('Enter a category name.', true);
      if (!MM.state.mess.categories.includes(val)) {
        MM.state.mess.categories.push(val);
        MM.saveState();
        MM.toast(`Category "${val}" added!`);
      }
    };
    container.querySelectorAll('[data-del-mcat]').forEach(btn => {
      btn.onclick = () => {
        if (MM.state.mess.categories.length <= 1) return MM.toast('Keep at least 1 category.', true);
        MM.state.mess.categories = MM.state.mess.categories.filter(c => c !== btn.dataset.delMcat);
        MM.saveState();
      };
    });

    // Cloud Sync
    const signInBtn = container.querySelector('#sync-signin-btn');
    if (signInBtn) signInBtn.onclick = () => MM.sync.signInWithGoogle();
    const signOutBtn = container.querySelector('#sync-signout-btn');
    if (signOutBtn) signOutBtn.onclick = () => MM.sync.signOut();
    const pushBtn = container.querySelector('#sync-push-btn');
    if (pushBtn) pushBtn.onclick = () => MM.sync.pushNow(false);
    const pullBtn = container.querySelector('#sync-pull-btn');
    if (pullBtn) pullBtn.onclick = () => MM.sync.pullNow();



    // JSON Backup
    container.querySelector('#backup-export-btn').onclick = () => {
      const blob = new Blob([JSON.stringify(MM.state, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `MessMate2.0-backup-${MM.todayISO()}.json`;
      a.click();
      URL.revokeObjectURL(url);
      MM.toast('JSON backup exported!');
    };

    const fileInput = container.querySelector('#backup-file-input');
    container.querySelector('#backup-import-btn').onclick = () => fileInput.click();
    fileInput.onchange = (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const reader = new FileReader();
      reader.onload = () => {
        try {
          const imported = JSON.parse(reader.result);
          if (!imported || (!imported.mess && !imported.personal)) {
            throw new Error('Invalid MessMate backup file');
          }
          if (!confirm('Restore this JSON backup? Current local data will be replaced.')) return;
          MM.saveSnapshot();
          MM.state = MM.normalizeState(imported);
          MM.saveState();
          MM.toast('Backup imported successfully!');
        } catch (err) {
          MM.toast('Invalid JSON backup file.', true);
        }
      };
      reader.readAsText(file);
    };

    // Quick Copy Separate
    container.querySelector('#set-copy-mess').onclick = () => MM.messUI.copyMessStatus();
    container.querySelector('#set-copy-personal').onclick = () => MM.personalUI.copyPersonalSummary();

    // Resets
    container.querySelector('#reset-mess-btn').onclick = () => {
      if (!confirm('Reset 8-Friends Mess data to defaults? Personal Finance & Notes will stay untouched.')) return;
      MM.state.mess = MM.createDefaultState().mess;
      MM.saveState();
      MM.toast('8-Friends Mess reset.');
    };
    container.querySelector('#reset-personal-btn').onclick = () => {
      if (!confirm('Reset Personal Finance transactions & accounts? Mess data will stay untouched.')) return;
      MM.state.personal = MM.createDefaultState().personal;
      MM.saveState();
      MM.toast('Personal Finance reset.');
    };
    container.querySelector('#reset-all-btn').onclick = () => {
      if (!confirm('Factory reset ALL MessMate2.0 data? Export a JSON backup first if needed.')) return;
      MM.state = MM.createDefaultState();
      MM.activeTab = 'mess';
      MM.saveState();
      MM.toast('All data reset to defaults.');
    };
  }
};
