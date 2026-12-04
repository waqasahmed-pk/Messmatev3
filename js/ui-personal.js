/* =========================================================
   MessMate2.0 — Personal Finance UI Module (100% Separate)
   Custom Accounts/Sub-Tabs, Budgets, Categories & Quick Copy
   ========================================================= */

window.MM = window.MM || {};

MM.personalUI = {
  selectedAccount: 'all',
  typeFilter: 'all',

  render(container) {
    const accounts = MM.state.personal.accounts;
    if (this.selectedAccount !== 'all' && !accounts.some(a => a.id === this.selectedAccount)) {
      this.selectedAccount = 'all';
    }

    const s = MM.calcPersonalSummary(this.selectedAccount);
    const currentAcc = accounts.find(a => a.id === this.selectedAccount);
    const accMap = {};
    accounts.forEach(a => accMap[a.id] = a);

    const txs = [...MM.state.personal.transactions]
      .filter(t => {
        if (this.selectedAccount !== 'all' && t.accountId !== this.selectedAccount && t.toAccountId !== this.selectedAccount) {
          return false;
        }
        if (this.typeFilter !== 'all' && t.type !== this.typeFilter) return false;
        return true;
      })
      .sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));

    const budgetPct = s.totalBudget > 0 ? Math.min(100, Math.round((s.totalExpenses / s.totalBudget) * 100)) : 0;
    const overBudget = s.totalBudget > 0 && s.totalExpenses > s.totalBudget;

    container.innerHTML = `
      <div class="section-header" style="margin-top:0;">
        <div>
          <h2>Personal Finance</h2>
          <p>Private bank credits, cash & custom accounts</p>
        </div>
        <button class="btn btn-sm btn-soft-accent" id="pers-copy-btn">📤 Copy Personal</button>
      </div>

      <!-- Editable Sub-Tabs (Accounts) -->
      <div class="sub-tabs" id="pers-sub-tabs">
        <button class="sub-tab-pill ${this.selectedAccount === 'all' ? 'active' : ''}" data-acc="all">🌐 All Accounts</button>
        ${accounts.map(a => `
          <button class="sub-tab-pill ${this.selectedAccount === a.id ? 'active' : ''}" data-acc="${a.id}">
            ${MM.esc(a.icon || '💳')} ${MM.esc(a.name)}
          </button>
        `).join('')}
        <button class="sub-tab-pill" id="pers-manage-acc-btn" style="border-style:dashed;">+ Manage Sub-Tabs</button>
      </div>

      <!-- Summary Cards -->
      <div class="glass-card stat-card">
        <div class="stat-label">
          <span>${currentAcc ? `${MM.esc(currentAcc.name)} Remaining Balance` : 'Total Remaining Credits'}</span>
          <div style="display:flex;gap:6px;">
            <button class="btn btn-sm" id="pers-card-adjust-bal">± Adjust Balance</button>
            ${currentAcc ? `<button class="btn btn-sm" id="pers-edit-cur-acc">✏️ Edit</button>` : ''}
          </div>
        </div>
        <div class="stat-value ${s.remainingBalance < 0 ? 'text-danger' : 'text-accent'}">${MM.fmtMoney(s.remainingBalance)}</div>

        ${s.totalBudget > 0 ? `
          <div style="margin-top:10px;">
            <div class="wallet-row small">
              <span>Monthly Budget: ${MM.fmtMoney(s.totalBudget)}</span>
              <span class="${overBudget ? 'text-danger' : 'text-accent'}">${budgetPct}% used</span>
            </div>
            <div class="progress-track">
              <div class="progress-fill ${overBudget ? 'over' : ''}" style="width:${budgetPct}%;"></div>
            </div>
          </div>
        ` : ''}
      </div>

      <div class="stat-grid-2">
        <div class="glass-card stat-card">
          <div class="stat-label">
            <span>Total Credits / In</span>
            <button class="inline-edit-btn text-accent" id="pers-card-adjust-cred" title="Adjust Credits">±</button>
          </div>
          <div class="stat-value text-accent" style="font-size:1.25rem;">${MM.fmtMoney(s.totalCredits)}</div>
        </div>
        <div class="glass-card stat-card">
          <div class="stat-label">
            <span>Total Expenses</span>
            <button class="inline-edit-btn text-danger" id="pers-card-adjust-exp" title="Adjust Expenses">±</button>
          </div>
          <div class="stat-value text-danger" style="font-size:1.25rem;">${MM.fmtMoney(s.totalExpenses)}</div>
        </div>
      </div>

      <!-- Action Buttons -->
      <div class="chip-row">
        <button class="btn btn-primary btn-sm" id="pers-add-credit-btn">+ Credit / Top-Up</button>
        <button class="btn btn-danger btn-sm" id="pers-add-exp-btn">- Add Expense</button>
        <button class="btn btn-soft-blue btn-sm" id="pers-transfer-btn">⇄ Transfer</button>
        <button class="btn btn-sm" id="pers-adjust-btn">± Adjust</button>
        <button class="btn btn-sm" id="pers-cats-btn">🏷️ Categories</button>
      </div>

      <!-- Individual Account Balances Overview (when All Accounts selected) -->
      ${this.selectedAccount === 'all' ? `
        <div class="glass-card">
          <div class="remaining-label" style="margin-bottom:8px;">ACCOUNT BALANCES</div>
          ${s.accounts.map(a => `
            <div class="setting-row">
              <div>
                <strong>${MM.esc(a.icon)} ${MM.esc(a.name)}</strong>
                ${a.budget > 0 ? `<div class="muted small">Budget: ${MM.fmtMoney(a.budget)}</div>` : ''}
              </div>
              <div style="display:flex;align-items:center;gap:6px;">
                <span class="mono ${a.balance < 0 ? 'text-danger' : 'text-accent'}" style="font-weight:700;">${MM.fmtMoney(a.balance)}</span>
                <button class="btn btn-sm" data-quick-adj-acc="${a.id}" title="Adjust Cash / Account Balance">± Adjust</button>
                <button class="icon-btn" data-quick-edit-acc="${a.id}" title="Edit Account & Budget">✏️</button>
              </div>
            </div>
          `).join('')}
        </div>
      ` : ''}

      <!-- Transactions List -->
      <div class="section-header">
        <div>
          <h2>Transactions</h2>
          <p>${txs.length} record${txs.length === 1 ? '' : 's'}</p>
        </div>
      </div>

      <div class="chip-row">
        ${['all','credit','expense','transfer','adjustment'].map(t => `
          <button class="sub-tab-pill ${this.typeFilter === t ? 'active' : ''}" data-tfilter="${t}">
            ${t === 'all' ? 'All' : t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        `).join('')}
      </div>

      <div class="stat-stack">
        ${txs.length === 0 ? `
          <div class="glass-card empty-state">
            No personal transactions yet. Add a Bank/Cash credit or expense above.
          </div>
        ` : txs.map(t => {
          const acc = accMap[t.accountId];
          const toAcc = accMap[t.toAccountId];
          const isPlus = t.type === 'credit' || (t.type === 'adjustment' && t.amount >= 0);
          const isTransfer = t.type === 'transfer';
          const badgeClass = isTransfer ? 'badge-blue' : (isPlus ? 'badge-accent' : 'badge-danger');
          const signStr = isTransfer ? '' : (isPlus ? '+' : '-');
          return `
            <div class="glass-card" style="padding:13px 15px;">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:10px;">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    <span class="badge ${badgeClass}">${MM.esc(t.type)}</span>
                    <strong>${isTransfer ? `${MM.esc(acc ? acc.name : '?')} → ${MM.esc(toAcc ? toAcc.name : '?')}` : MM.esc(t.category || 'General')}</strong>
                  </div>
                  <div class="muted small" style="margin-top:4px;">
                    ${MM.fmtDateShort(t.date)} • ${MM.esc(acc ? acc.name : 'Account')}
                    ${t.note ? ` • ${MM.esc(t.note)}` : ''}
                  </div>
                </div>
                <div style="text-align:right;">
                  <div class="mono ${isTransfer ? 'text-blue' : (isPlus ? 'text-accent' : 'text-danger')}" style="font-weight:700;font-size:1rem;">
                    ${signStr}${MM.fmtMoney(Math.abs(t.amount))}
                  </div>
                  <div style="margin-top:4px;display:flex;gap:4px;justify-content:flex-end;">
                    <button class="inline-edit-btn" data-edit-tx="${t.id}" title="Edit">✏️</button>
                    <button class="inline-edit-btn text-danger" data-del-tx="${t.id}" title="Delete">🗑️</button>
                  </div>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    // Bind events
    container.querySelector('#pers-copy-btn').onclick = () => this.copyPersonalSummary();
    container.querySelectorAll('[data-acc]').forEach(btn => {
      btn.onclick = () => {
        this.selectedAccount = btn.dataset.acc;
        this.render(container);
      };
    });
    container.querySelector('#pers-manage-acc-btn').onclick = () => this.openAccountsManager();
    const editCur = container.querySelector('#pers-edit-cur-acc');
    if (editCur) editCur.onclick = () => this.openAccountEditModal(this.selectedAccount);

    container.querySelector('#pers-card-adjust-bal').onclick = () => this.openTxModal('adjustment');
    container.querySelector('#pers-card-adjust-cred').onclick = () => this.openTxModal('adjustment', null, 'credit');
    container.querySelector('#pers-card-adjust-exp').onclick = () => this.openTxModal('adjustment', null, 'expense');
    container.querySelectorAll('[data-quick-adj-acc]').forEach(btn => {
      btn.onclick = () => this.openTxModal('adjustment', null, 'balance', btn.dataset.quickAdjAcc);
    });
    container.querySelectorAll('[data-quick-edit-acc]').forEach(btn => {
      btn.onclick = () => this.openAccountEditModal(btn.dataset.quickEditAcc);
    });

    container.querySelector('#pers-add-credit-btn').onclick = () => this.openTxModal('credit');
    container.querySelector('#pers-add-exp-btn').onclick = () => this.openTxModal('expense');
    container.querySelector('#pers-transfer-btn').onclick = () => this.openTxModal('transfer');
    container.querySelector('#pers-adjust-btn').onclick = () => this.openTxModal('adjustment');
    container.querySelector('#pers-cats-btn').onclick = () => this.openCategoriesModal();

    container.querySelectorAll('[data-tfilter]').forEach(btn => {
      btn.onclick = () => {
        this.typeFilter = btn.dataset.tfilter;
        this.render(container);
      };
    });

    container.querySelectorAll('[data-edit-tx]').forEach(btn => {
      btn.onclick = () => {
        const tx = MM.state.personal.transactions.find(x => x.id === btn.dataset.editTx);
        if (tx) this.openTxModal(tx.type, tx);
      };
    });
    container.querySelectorAll('[data-del-tx]').forEach(btn => {
      btn.onclick = () => {
        if (!confirm('Delete this personal transaction?')) return;
        MM.state.personal.transactions = MM.state.personal.transactions.filter(x => x.id !== btn.dataset.delTx);
        MM.saveState();
        MM.toast('Transaction deleted.');
      };
    });
  },

  openTxModal(type, existing = null, adjustTarget = 'balance', presetAccountId = null) {
    const accounts = MM.state.personal.accounts;
    const defaultAcc = presetAccountId || (this.selectedAccount !== 'all' ? this.selectedAccount : (accounts[0] && accounts[0].id));
    const cats = type === 'credit' ? MM.state.personal.incomeCategories : MM.state.personal.expenseCategories;

    const tx = existing ? { ...existing } : {
      id: MM.uid('ptx'),
      date: MM.todayISO(),
      type,
      accountId: defaultAcc,
      toAccountId: accounts[1] ? accounts[1].id : defaultAcc,
      category: cats[0] || 'Other',
      amount: '',
      note: '',
      createdAt: Date.now()
    };

    const titles = {
      credit: existing ? 'Edit Credit / Top-Up' : 'Add Credit / Top-Up',
      expense: existing ? 'Edit Personal Expense' : 'Add Personal Expense',
      transfer: existing ? 'Edit Account Transfer' : 'Transfer Between Accounts',
      adjustment: existing ? 'Edit Balance Adjustment' : 'Adjust Account Balance (±)'
    };

    const html = `
      <div class="modal-header">
        <h3>${titles[type] || 'Transaction'}</h3>
        <button class="icon-btn" onclick="MM.closeModal()">✕</button>
      </div>

      <div class="form-group">
        <label class="form-label">${type === 'transfer' ? 'From Account' : 'Account'}</label>
        <select id="ptx-acc" class="select">
          ${accounts.map(a => `<option value="${a.id}" ${tx.accountId === a.id ? 'selected' : ''}>${MM.esc(a.icon)} ${MM.esc(a.name)}</option>`).join('')}
        </select>
      </div>

      ${type === 'transfer' ? `
        <div class="form-group">
          <label class="form-label">To Account</label>
          <select id="ptx-to-acc" class="select">
            ${accounts.map(a => `<option value="${a.id}" ${tx.toAccountId === a.id ? 'selected' : ''}>${MM.esc(a.icon)} ${MM.esc(a.name)}</option>`).join('')}
          </select>
        </div>
      ` : ''}

      ${(type === 'credit' || type === 'expense') ? `
        <div class="form-group">
          <label class="form-label">Category</label>
          <select id="ptx-cat" class="select">
            ${cats.map(c => `<option value="${MM.esc(c)}" ${tx.category === c ? 'selected' : ''}>${MM.esc(c)}</option>`).join('')}
          </select>
        </div>
      ` : ''}

      ${type === 'adjustment' ? `
        <div class="form-group">
          <label class="form-label">Direction</label>
          <div class="segmented">
            <button type="button" class="segmented-btn ${(Number(tx.amount) || 0) >= 0 ? 'active' : ''}" id="padj-plus">+ Increase</button>
            <button type="button" class="segmented-btn ${(Number(tx.amount) || 0) < 0 ? 'active' : ''}" id="padj-minus">- Decrease</button>
          </div>
        </div>
      ` : ''}

      <div class="form-group">
        <label class="form-label">Amount (${MM.esc(MM.state.settings.currency)})</label>
        <input type="number" step="any" id="ptx-amt" class="input mono" placeholder="0" value="${tx.amount === '' ? '' : Math.abs(tx.amount)}" />
      </div>

      <div class="form-group">
        <label class="form-label">Date</label>
        <input type="date" id="ptx-date" class="input" value="${MM.esc(tx.date)}" />
      </div>

      <div class="form-group">
        <label class="form-label">Note (Optional)</label>
        <input type="text" id="ptx-note" class="input" placeholder="Details..." value="${MM.esc(tx.note || '')}" />
      </div>

      <button class="btn btn-primary btn-full" id="ptx-save-btn">✓ Save</button>
    `;

    const box = MM.openModal(html);
    let adjSign = (Number(tx.amount) || 0) < 0 ? -1 : 1;
    if (type === 'adjustment') {
      const p = box.querySelector('#padj-plus');
      const m = box.querySelector('#padj-minus');
      p.onclick = () => { adjSign = 1; p.classList.add('active'); m.classList.remove('active'); };
      m.onclick = () => { adjSign = -1; m.classList.add('active'); p.classList.remove('active'); };
    }
    box.querySelector('#ptx-amt').focus();

    box.querySelector('#ptx-save-btn').onclick = () => {
      const raw = Math.abs(Number(box.querySelector('#ptx-amt').value) || 0);
      if (raw <= 0) return MM.toast('Enter a valid amount.', true);

      const accId = box.querySelector('#ptx-acc').value;
      const toAccEl = box.querySelector('#ptx-to-acc');
      const toAccId = toAccEl ? toAccEl.value : null;
      if (type === 'transfer' && accId === toAccId) {
        return MM.toast('Choose two different accounts for transfer.', true);
      }

      const catEl = box.querySelector('#ptx-cat');
      const finalRecord = {
        id: tx.id,
        date: box.querySelector('#ptx-date').value || MM.todayISO(),
        type,
        accountId: accId,
        toAccountId: toAccId,
        category: catEl ? catEl.value : (type === 'adjustment' ? 'Adjustment' : 'Transfer'),
        amount: type === 'adjustment' ? (adjustTarget === 'expense' ? raw * adjSign * -1 : raw * adjSign) : raw,
        note: box.querySelector('#ptx-note').value.trim(),
        createdAt: tx.createdAt || Date.now()
      };

      if (existing) {
        const idx = MM.state.personal.transactions.findIndex(x => x.id === existing.id);
        if (idx !== -1) MM.state.personal.transactions[idx] = finalRecord;
        MM.toast('Transaction updated!');
      } else {
        MM.state.personal.transactions.push(finalRecord);
        MM.toast('Transaction saved!');
      }

      MM.closeModal();
      MM.saveState();
    };
  },

  openAccountsManager() {
    const accounts = MM.state.personal.accounts;
    const html = `
      <div class="modal-header">
        <h3>Manage Personal Sub-Tabs / Accounts</h3>
        <button class="icon-btn" onclick="MM.closeModal()">✕</button>
      </div>
      <div class="form-group">
        <label class="form-label">Add New Account / Sub-Tab</label>
        <div style="display:flex;gap:8px;">
          <input type="text" id="new-acc-icon" class="input" style="width:60px;text-align:center;" value="💳" />
          <input type="text" id="new-acc-name" class="input" placeholder="e.g. Meezan Bank, Savings" />
          <button class="btn btn-primary" id="new-acc-add-btn">Add</button>
        </div>
      </div>
      <div style="margin-top:10px;">
        ${accounts.map((a, idx) => `
          <div class="setting-row">
            <div>
              <strong>${MM.esc(a.icon)} ${MM.esc(a.name)}</strong>
              <div class="muted small">Budget: ${a.budget > 0 ? MM.fmtMoney(a.budget) : 'Not set'}</div>
            </div>
            <div style="display:flex;gap:4px;">
              <button class="icon-btn" data-acc-up="${idx}" ${idx === 0 ? 'disabled' : ''}>↑</button>
              <button class="icon-btn" data-acc-down="${idx}" ${idx === accounts.length - 1 ? 'disabled' : ''}>↓</button>
              <button class="icon-btn" data-acc-edit="${a.id}">✏️</button>
              <button class="icon-btn text-danger" data-acc-del="${a.id}">🗑️</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;
    const box = MM.openModal(html);

    box.querySelector('#new-acc-add-btn').onclick = () => {
      const name = box.querySelector('#new-acc-name').value.trim();
      const icon = box.querySelector('#new-acc-icon').value.trim() || '💳';
      if (!name) return MM.toast('Enter an account name.', true);
      MM.state.personal.accounts.push({ id: MM.uid('acc'), name, icon, budget: 0 });
      MM.saveState();
      this.openAccountsManager();
      MM.toast(`Account "${name}" added!`);
    };

    box.querySelectorAll('[data-acc-up]').forEach(btn => {
      btn.onclick = () => {
        const i = Number(btn.dataset.accUp);
        if (i > 0) {
          const arr = MM.state.personal.accounts;
          [arr[i - 1], arr[i]] = [arr[i], arr[i - 1]];
          MM.saveState();
          this.openAccountsManager();
        }
      };
    });
    box.querySelectorAll('[data-acc-down]').forEach(btn => {
      btn.onclick = () => {
        const i = Number(btn.dataset.accDown);
        const arr = MM.state.personal.accounts;
        if (i < arr.length - 1) {
          [arr[i + 1], arr[i]] = [arr[i], arr[i + 1]];
          MM.saveState();
          this.openAccountsManager();
        }
      };
    });
    box.querySelectorAll('[data-acc-edit]').forEach(btn => {
      btn.onclick = () => this.openAccountEditModal(btn.dataset.accEdit);
    });
    box.querySelectorAll('[data-acc-del]').forEach(btn => {
      btn.onclick = () => {
        if (MM.state.personal.accounts.length <= 1) return MM.toast('Keep at least 1 account.', true);
        if (!confirm('Delete this account sub-tab?')) return;
        MM.state.personal.accounts = MM.state.personal.accounts.filter(a => a.id !== btn.dataset.accDel);
        MM.saveState();
        this.openAccountsManager();
        MM.toast('Account deleted.');
      };
    });
  },

  openAccountEditModal(accId) {
    const acc = MM.state.personal.accounts.find(a => a.id === accId);
    if (!acc) return;
    const html = `
      <div class="modal-header">
        <h3>Edit Account & Budget</h3>
        <button class="icon-btn" onclick="MM.closeModal()">✕</button>
      </div>
      <div class="form-group">
        <label class="form-label">Icon & Name</label>
        <div style="display:flex;gap:8px;">
          <input type="text" id="eacc-icon" class="input" style="width:64px;text-align:center;" value="${MM.esc(acc.icon || '💳')}" />
          <input type="text" id="eacc-name" class="input" value="${MM.esc(acc.name)}" />
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Monthly Expense Budget (0 = disabled)</label>
        <input type="number" step="any" id="eacc-budget" class="input mono" value="${acc.budget || 0}" />
      </div>
      <button class="btn btn-primary btn-full" id="eacc-save-btn">Save Account</button>
    `;
    const box = MM.openModal(html);
    box.querySelector('#eacc-save-btn').onclick = () => {
      const name = box.querySelector('#eacc-name').value.trim();
      if (!name) return MM.toast('Name required.', true);
      acc.name = name;
      acc.icon = box.querySelector('#eacc-icon').value.trim() || '💳';
      acc.budget = Math.max(0, Number(box.querySelector('#eacc-budget').value) || 0);
      MM.closeModal();
      MM.saveState();
      MM.toast('Account updated!');
    };
  },

  openCategoriesModal() {
    const inc = MM.state.personal.incomeCategories;
    const exp = MM.state.personal.expenseCategories;
    const html = `
      <div class="modal-header">
        <h3>Personal Categories</h3>
        <button class="icon-btn" onclick="MM.closeModal()">✕</button>
      </div>
      <div class="form-group">
        <label class="form-label">Add Category</label>
        <div style="display:flex;gap:6px;">
          <select id="pcat-type" class="select" style="width:120px;">
            <option value="expense">Expense</option>
            <option value="income">Credit/In</option>
          </select>
          <input type="text" id="pcat-name" class="input" placeholder="Category name" />
          <button class="btn btn-primary" id="pcat-add-btn">Add</button>
        </div>
      </div>
      <div class="remaining-label" style="margin:12px 0 6px;">EXPENSE CATEGORIES</div>
      <div class="chip-row" style="margin-bottom:14px;">
        ${exp.map(c => `
          <span class="sub-tab-pill">${MM.esc(c)} <button class="inline-edit-btn text-danger" data-del-pcat="expense" data-val="${MM.esc(c)}">✕</button></span>
        `).join('')}
      </div>
      <div class="remaining-label" style="margin:12px 0 6px;">CREDIT / INCOME CATEGORIES</div>
      <div class="chip-row">
        ${inc.map(c => `
          <span class="sub-tab-pill">${MM.esc(c)} <button class="inline-edit-btn text-danger" data-del-pcat="income" data-val="${MM.esc(c)}">✕</button></span>
        `).join('')}
      </div>
    `;
    const box = MM.openModal(html);
    box.querySelector('#pcat-add-btn').onclick = () => {
      const type = box.querySelector('#pcat-type').value;
      const name = box.querySelector('#pcat-name').value.trim();
      if (!name) return MM.toast('Enter a category name.', true);
      const arr = type === 'income' ? MM.state.personal.incomeCategories : MM.state.personal.expenseCategories;
      if (!arr.includes(name)) arr.push(name);
      MM.saveState();
      this.openCategoriesModal();
      MM.toast(`Category "${name}" added!`);
    };
    box.querySelectorAll('[data-del-pcat]').forEach(btn => {
      btn.onclick = () => {
        const type = btn.dataset.delPcat;
        const val = btn.dataset.val;
        const key = type === 'income' ? 'incomeCategories' : 'expenseCategories';
        if (MM.state.personal[key].length <= 1) return MM.toast('Keep at least 1 category.', true);
        MM.state.personal[key] = MM.state.personal[key].filter(x => x !== val);
        MM.saveState();
        this.openCategoriesModal();
      };
    });
  },

  /* ---------- Separate Personal Finance Quick Copy ---------- */
  copyPersonalSummary() {
    const s = MM.calcPersonalSummary('all');
    const lines = [
      `💳 *PERSONAL FINANCE SUMMARY* (${MM.todayISO()})`,
      `────────────────────`,
      `💰 Remaining Credits: ${MM.fmtMoney(s.remainingBalance)}`,
      `📥 Total Credits/In: ${MM.fmtMoney(s.totalCredits)}`,
      `📤 Total Expenses: ${MM.fmtMoney(s.totalExpenses)}`,
      `────────────────────`,
      `🏦 *ACCOUNTS:*`
    ];
    s.accounts.forEach(a => {
      lines.push(`• ${a.name}: ${MM.fmtMoney(a.balance)} (In: ${MM.fmtMoney(a.credits)} | Out: ${MM.fmtMoney(a.expenses)})`);
    });
    const catKeys = Object.keys(s.categoryExpenses);
    if (catKeys.length > 0) {
      lines.push(`────────────────────`, `🏷️ *EXPENSE BY CATEGORY:*`);
      catKeys.sort((a, b) => s.categoryExpenses[b] - s.categoryExpenses[a]).forEach(k => {
        lines.push(`• ${k}: ${MM.fmtMoney(s.categoryExpenses[k])}`);
      });
    }
    MM.copyText(lines.join('\n'), 'Personal Finance summary copied!');
  }
};
