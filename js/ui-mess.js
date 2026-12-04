/* =========================================================
   MessMate2.0 — 8-Friends Mess UI Module
   Dash | + Log Expense (Multi-Meal, Default Dinner) | Ledger
   ========================================================= */

window.MM = window.MM || {};

MM.messUI = {
  view: 'dash', // 'dash' | 'ledger'
  ledgerFilter: 'all',

  render(container) {
    if (this.view === 'ledger') {
      this.renderLedger(container);
    } else {
      this.renderDash(container);
    }
  },

  renderDash(container) {
    const s = MM.calcMessSummary();
    const depCount = MM.state.mess.deposits.length;
    const memberCount = MM.state.mess.members.length;

    container.innerHTML = `
      <div class="stat-stack">
        <div class="glass-card stat-card">
          <div class="stat-label">
            <span>Total Pool Collected</span>
            <div style="display:flex;gap:6px;">
              <button class="btn btn-sm" id="mess-adjust-pool-btn">± Adjust Pool</button>
              <button class="btn btn-sm" id="mess-edit-pool-btn">Deposits (${depCount})</button>
            </div>
          </div>
          <div class="stat-value">${MM.fmtMoney(s.totalPoolCollected)}</div>
        </div>

        <div class="glass-card stat-card">
          <div class="stat-label">
            <span>Total Expense to Date</span>
            <button class="btn btn-sm" id="mess-adjust-exp-btn">± Adjust Expense</button>
          </div>
          <div class="stat-value">${MM.fmtMoney(s.totalExpense)}</div>
          <div class="stat-sub">Meals: ${MM.fmtMoney(s.totalMeals)} &nbsp;|&nbsp; Groceries: ${MM.fmtMoney(s.totalGroceries)}</div>
        </div>

        <div class="glass-card stat-card">
          <div class="stat-label"><span>Net Remaining Pool</span></div>
          <div class="stat-value ${s.netRemaining < 0 ? 'text-danger' : 'text-accent'}">${MM.fmtMoney(s.netRemaining)}</div>
        </div>
      </div>

      <div class="section-header">
        <div>
          <h2>Member Wallets</h2>
          <p>Manage individual balances, top-ups & adjustments</p>
        </div>
      </div>

      <div class="chip-row">
        <button class="btn btn-soft-blue btn-sm" id="mess-deposits-btn">📋 Deposits (${depCount})</button>
        <button class="btn btn-soft-accent btn-sm" id="mess-copy-status-btn">📤 Copy Status</button>
        <button class="btn btn-sm" id="mess-add-member-btn">👤 + Member</button>
        <button class="btn btn-sm" id="mess-bulk-topup-btn">➕ Bulk Top-Up (All ${memberCount})</button>
      </div>

      <div class="stat-stack" id="mess-wallets-list">
        ${s.wallets.map((w) => {
          const isDeficit = w.remaining < 0;
          return `
            <div class="glass-card wallet-card ${isDeficit ? 'deficit-card' : ''}">
              <div class="wallet-top">
                <div class="wallet-name-wrap">
                  <span class="wallet-name">${MM.esc(w.name)}</span>
                  <button class="inline-edit-btn" data-edit-member="${w.id}" title="Edit / Delete Member">✏️</button>
                </div>
                ${isDeficit ? '<span class="badge badge-danger">DEFICIT</span>' : ''}
              </div>

              <div class="wallet-rows">
                <div class="wallet-row">
                  <span>Deposited:</span>
                  <span class="val">${MM.fmtMoney(w.deposited)}</span>
                </div>
                ${w.adjustments !== 0 ? `
                <div class="wallet-row">
                  <span>Adjustments:</span>
                  <span class="val ${w.adjustments < 0 ? 'text-danger' : 'text-accent'}">${MM.fmtMoney(w.adjustments, true)}</span>
                </div>` : ''}
                <div class="wallet-row">
                  <span>Meals (${w.mealCount}):</span>
                  <span class="val">-${MM.fmtMoney(w.mealSpent)}</span>
                </div>
                <div class="wallet-row">
                  <span>Groceries:</span>
                  <span class="val">-${MM.fmtMoney(w.grocerySpent)}</span>
                </div>
              </div>

              <div class="wallet-footer">
                <div>
                  <div class="remaining-label">REMAINING</div>
                  <div class="remaining-val ${isDeficit ? 'text-danger' : 'text-accent'}">${MM.fmtMoney(w.remaining)}</div>
                </div>
                <div class="chip-row">
                  <button class="btn btn-sm" data-adjust-member="${w.id}" title="Increase or Decrease Balance">± Adjust</button>
                  <button class="btn btn-sm btn-soft-accent" data-topup-member="${w.id}">+ Top Up</button>
                </div>
              </div>
            </div>
          `;
        }).join('')}
      </div>
    `;

    // Bind actions
    const openDep = () => this.openDepositsModal();
    container.querySelector('#mess-deposits-btn').onclick = openDep;
    container.querySelector('#mess-edit-pool-btn').onclick = openDep;
    container.querySelector('#mess-adjust-pool-btn').onclick = () => this.openBulkTopUpModal(true);
    container.querySelector('#mess-adjust-exp-btn').onclick = () => this.openExpenseAdjustmentModal();
    container.querySelector('#mess-copy-status-btn').onclick = () => this.copyMessStatus();
    container.querySelector('#mess-add-member-btn').onclick = () => this.openMemberModal(null);
    container.querySelector('#mess-bulk-topup-btn').onclick = () => this.openBulkTopUpModal();

    container.querySelectorAll('[data-edit-member]').forEach((btn) => {
      btn.onclick = () => this.openMemberModal(btn.dataset.editMember);
    });
    container.querySelectorAll('[data-topup-member]').forEach((btn) => {
      btn.onclick = () => this.openSingleTopUpModal(btn.dataset.topupMember, 'deposit');
    });
    container.querySelectorAll('[data-adjust-member]').forEach((btn) => {
      btn.onclick = () => this.openSingleTopUpModal(btn.dataset.adjustMember, 'adjustment');
    });
  },

  renderLedger(container) {
    const members = MM.state.mess.members;
    const memberMap = {};
    members.forEach(m => { memberMap[m.id] = m.name; });

    const allExpenses = [...MM.state.mess.expenses].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (b.createdAt || 0) - (a.createdAt || 0));
    const filtered = allExpenses.filter((exp) => {
      if (this.ledgerFilter === 'all') return true;
      return (exp.items || []).some(it => it.type === this.ledgerFilter);
    });

    container.innerHTML = `
      <div class="section-header">
        <div>
          <h2>Expense Ledger</h2>
          <p>${filtered.length} Record${filtered.length === 1 ? '' : 's'}</p>
        </div>
        <button class="btn btn-sm btn-soft-accent" id="ledger-copy-all-btn">📤 Copy Status</button>
      </div>

      <div class="chip-row">
        <button class="sub-tab-pill ${this.ledgerFilter === 'all' ? 'active' : ''}" data-lfilter="all">All</button>
        <button class="sub-tab-pill ${this.ledgerFilter === 'meal' ? 'active' : ''}" data-lfilter="meal">Meals</button>
        <button class="sub-tab-pill ${this.ledgerFilter === 'grocery' ? 'active' : ''}" data-lfilter="grocery">Groceries</button>
      </div>

      ${filtered.length === 0 ? `
        <div class="glass-card empty-state">
          No expense records yet. Tap the green <strong>+</strong> button below to log your first daily expense.
        </div>
      ` : filtered.map((exp) => {
        const items = exp.items || [];
        let mealTotal = 0, grocTotal = 0;
        items.forEach(it => {
          const amt = Number(it.amount) || 0;
          if (it.type === 'grocery') grocTotal += amt;
          else mealTotal += amt;
        });
        const grandTotal = mealTotal + grocTotal;
        const presentIds = (exp.presentIds || []).filter(id => !!memberMap[id]);
        const absentMembers = members.filter(m => !presentIds.includes(m.id));
        const presentCount = presentIds.length;
        const absentCount = absentMembers.length;
        const mealPerHead = presentCount > 0 ? mealTotal / presentCount : 0;
        const grocPerHead = members.length > 0 ? grocTotal / members.length : 0;
        const presentPay = mealPerHead + grocPerHead;
        const absentPay = grocPerHead;

        return `
          <div class="glass-card ledger-card">
            <div class="ledger-head">
              <div>
                <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
                  <span class="date-pill">${MM.fmtDateShort(exp.date)}</span>
                  <strong>${MM.esc(exp.mealType || 'Dinner')}</strong>
                </div>
                <div class="remaining-label">TOTAL BILL</div>
                <div class="mono" style="font-size:1.35rem;font-weight:700;">${MM.fmtMoney(grandTotal)}</div>
              </div>
              <div class="ledger-actions">
                <button class="icon-btn" data-copy-exp="${exp.id}" title="Copy Record">📤</button>
                <button class="icon-btn" data-edit-exp="${exp.id}" title="Edit Record">✏️</button>
                <button class="icon-btn text-danger" data-del-exp="${exp.id}" title="Delete Record">🗑️</button>
              </div>
            </div>

            <div>
              <div class="remaining-label" style="margin-bottom:4px;">ITEMIZED BILL</div>
              ${items.map(it => `
                <div class="ledger-item-row">
                  <div>
                    <span class="badge ${it.type === 'grocery' ? 'badge-blue' : 'badge-amber'}">${it.type === 'grocery' ? 'Grocery' : 'Meal'}</span>
                    <strong style="margin-left:6px;">${MM.esc(it.category)}</strong>
                    ${it.note ? `<span class="muted"> (${MM.esc(it.note)})</span>` : ''}
                  </div>
                  <span class="mono">${MM.fmtMoney(it.amount)}</span>
                </div>
              `).join('')}
            </div>

            <div class="split-box">
              <div class="remaining-label">SPLIT LOGIC</div>
              <div class="wallet-row">
                <span>Present (<span class="text-accent">${presentCount}</span>) pay:</span>
                <span class="val">${MM.fmtMoney(presentPay)}</span>
              </div>
              <div class="wallet-row">
                <span>Absent (${absentCount}) pay:</span>
                <span class="val">${MM.fmtMoney(absentPay)}</span>
              </div>
              ${absentMembers.length > 0 ? `
                <div style="border-top:1px solid var(--glass-border);padding-top:8px;margin-top:4px;">
                  <div class="remaining-label">ABSENT MEMBERS:</div>
                  <div class="absent-tags">
                    ${absentMembers.map(m => `<span class="absent-tag">${MM.esc(m.name)}</span>`).join('')}
                  </div>
                </div>
              ` : ''}
            </div>
          </div>
        `;
      }).join('')}
    `;

    container.querySelector('#ledger-copy-all-btn').onclick = () => this.copyMessStatus();
    container.querySelectorAll('[data-lfilter]').forEach(btn => {
      btn.onclick = () => {
        this.ledgerFilter = btn.dataset.lfilter;
        this.renderLedger(container);
      };
    });
    container.querySelectorAll('[data-edit-exp]').forEach(btn => {
      btn.onclick = () => this.openExpenseModal(btn.dataset.editExp);
    });
    container.querySelectorAll('[data-del-exp]').forEach(btn => {
      btn.onclick = () => {
        if (!confirm('Delete this expense record? Balances will recalculate automatically.')) return;
        MM.state.mess.expenses = MM.state.mess.expenses.filter(e => e.id !== btn.dataset.delExp);
        MM.saveState();
        MM.toast('Expense record deleted.');
      };
    });
    container.querySelectorAll('[data-copy-exp]').forEach(btn => {
      btn.onclick = () => this.copySingleExpense(btn.dataset.copyExp);
    });
  },

  /* ---------- Log / Edit Daily Expense Modal ---------- */
  openExpenseModal(editId = null) {
    const members = MM.state.mess.members;
    const existing = editId ? MM.state.mess.expenses.find(e => e.id === editId) : null;

    let draft = existing ? JSON.parse(JSON.stringify(existing)) : {
      id: MM.uid('exp'),
      date: MM.todayISO(),
      mealType: 'Dinner',
      multiMeal: false,
      presentIds: members.map(m => m.id),
      items: [
        { type: 'meal', category: MM.state.mess.categories[0] || 'Vegetables', note: '', amount: '' }
      ],
      createdAt: Date.now()
    };

    const mealOptions = ['Breakfast', 'Lunch', 'Dinner', 'Tea / Snacks'];

    const renderModalContent = () => {
      const cats = MM.state.mess.categories;
      const presentCount = draft.presentIds.length;
      const totalMembers = members.length || 1;

      let mealSum = 0, grocSum = 0;
      draft.items.forEach(it => {
        const amt = Number(it.amount) || 0;
        if (it.type === 'grocery') grocSum += amt;
        else mealSum += amt;
      });
      const mealHead = presentCount > 0 ? mealSum / presentCount : 0;
      const grocHead = grocSum / totalMembers;
      const presentPay = mealHead + grocHead;
      const absentPay = grocHead;
      const grandTotal = mealSum + grocSum;

      const html = `
        <div class="modal-header">
          <h3>${existing ? 'Edit Daily Expense' : 'Log Daily Expense'}</h3>
          <button class="icon-btn" id="exp-close-btn">✕</button>
        </div>

        <div class="form-group">
          <label class="form-label">DATE</label>
          <input type="date" id="exp-date" class="input" value="${MM.esc(draft.date)}" />
        </div>

        <div class="form-group">
          <div class="form-label">
            <span>MEAL TYPE</span>
            <label style="display:flex;align-items:center;gap:8px;cursor:pointer;">
              <span>MULTI-MEAL</span>
              <span class="switch">
                <input type="checkbox" id="exp-multi-toggle" ${draft.multiMeal ? 'checked' : ''} />
                <span class="slider"></span>
              </span>
            </label>
          </div>
          ${!draft.multiMeal ? `
            <div class="input" style="text-align:center;font-weight:600;">Dinner (Default)</div>
          ` : `
            <div class="chip-row" style="margin-bottom:6px;">
              ${mealOptions.map(opt => `
                <button type="button" class="sub-tab-pill ${draft.mealType === opt ? 'active' : ''}" data-meal-opt="${opt}">${opt}</button>
              `).join('')}
            </div>
            <input type="text" id="exp-meal-custom" class="input" placeholder="Or type custom meal (e.g. Lunch + Dinner)" value="${MM.esc(draft.mealType)}" />
          `}
        </div>

        <div class="form-group">
          <div class="form-label">
            <span>ATTENDANCE (MEAL SPLIT)</span>
            <div style="display:flex;align-items:center;gap:8px;">
              <button type="button" class="inline-edit-btn text-blue" id="att-all-btn">All</button>
              <button type="button" class="inline-edit-btn" id="att-none-btn">None</button>
              <span class="badge badge-accent">${presentCount}/${members.length} Present</span>
            </div>
          </div>
          <div class="attendance-grid">
            ${members.map(m => {
              const isPres = draft.presentIds.includes(m.id);
              return `
                <button type="button" class="att-btn ${isPres ? 'present' : ''}" data-att-id="${m.id}">
                  <span>${MM.esc(m.name)}</span>
                  <span class="att-dot"></span>
                </button>
              `;
            }).join('')}
          </div>
          <p class="muted small" style="margin:6px 0 0;font-style:italic;">
            • Members marked absent pay 0 for Meals, but still split Groceries equally.
          </p>
        </div>

        <div class="form-group">
          <div class="form-label">
            <span>PURCHASED ITEMS</span>
            <button type="button" class="btn btn-sm" id="exp-manage-cats-btn">+ New / Manage Category</button>
          </div>

          <div id="exp-items-wrap">
            ${draft.items.map((it, idx) => `
              <div class="item-row-box" data-item-idx="${idx}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;">
                  <div class="segmented" style="flex:1;">
                    <button type="button" class="segmented-btn ${it.type !== 'grocery' ? 'active' : ''}" data-set-type="meal" data-idx="${idx}">Meal</button>
                    <button type="button" class="segmented-btn ${it.type === 'grocery' ? 'active' : ''}" data-set-type="grocery" data-idx="${idx}">Grocery</button>
                  </div>
                  ${draft.items.length > 1 ? `<button type="button" class="icon-btn text-danger" data-del-row="${idx}" title="Remove Row">✕</button>` : ''}
                </div>

                <select class="select" data-item-cat="${idx}">
                  ${cats.map(c => `<option value="${MM.esc(c)}" ${it.category === c ? 'selected' : ''}>${MM.esc(c)}</option>`).join('')}
                </select>

                <input type="text" class="input" data-item-note="${idx}" placeholder="Item detail / note (optional)" value="${MM.esc(it.note || '')}" />
                <input type="number" step="any" class="input mono" data-item-amt="${idx}" placeholder="Amount (${MM.esc(MM.state.settings.currency)} 0)" value="${it.amount === '' ? '' : it.amount}" />
              </div>
            `).join('')}
          </div>

          <button type="button" class="btn btn-sm btn-soft-accent" id="exp-add-row-btn">+ Add Row</button>
        </div>

        <div class="live-preview-box">
          <div class="remaining-label" style="margin-bottom:8px;">LIVE CALCULATION PREVIEW</div>
          <div class="wallet-row" style="margin-bottom:4px;">
            <span>Meal (Present Only)</span>
            <span class="val text-accent">${MM.fmtMoney(mealSum)} ÷ ${presentCount} = ${MM.fmtMoney(mealHead)}/head</span>
          </div>
          <div class="wallet-row" style="margin-bottom:8px;">
            <span>Grocery (All ${totalMembers})</span>
            <span class="val text-blue">${MM.fmtMoney(grocSum)} ÷ ${totalMembers} = ${MM.fmtMoney(grocHead)}/head</span>
          </div>
          <div class="wallet-row" style="border-top:1px solid var(--glass-border);padding-top:8px;font-size:0.82rem;">
            <span>Present pay: <strong class="mono">${MM.fmtMoney(presentPay)}</strong></span>
            <span>Absent pay: <strong class="mono">${MM.fmtMoney(absentPay)}</strong></span>
          </div>
          <div style="text-align:center;margin-top:12px;">
            <div class="remaining-label">TOTAL BILL</div>
            <div class="mono" style="font-size:1.7rem;font-weight:800;">${MM.fmtMoney(grandTotal)}</div>
          </div>
        </div>

        <button type="button" class="btn btn-primary btn-full" id="exp-save-btn">✓ ${existing ? 'Update Record' : 'Save Record'}</button>
      `;

      const box = MM.openModal(html);

      box.querySelector('#exp-close-btn').onclick = () => MM.closeModal();
      box.querySelector('#exp-date').onchange = (e) => { draft.date = e.target.value; };
      box.querySelector('#exp-multi-toggle').onchange = (e) => {
        draft.multiMeal = e.target.checked;
        if (!draft.multiMeal) draft.mealType = 'Dinner';
        renderModalContent();
      };

      const customMealInput = box.querySelector('#exp-meal-custom');
      if (customMealInput) {
        customMealInput.oninput = (e) => { draft.mealType = e.target.value; };
      }
      box.querySelectorAll('[data-meal-opt]').forEach(btn => {
        btn.onclick = () => {
          draft.mealType = btn.dataset.mealOpt;
          renderModalContent();
        };
      });

      box.querySelector('#att-all-btn').onclick = () => {
        draft.presentIds = members.map(m => m.id);
        renderModalContent();
      };
      box.querySelector('#att-none-btn').onclick = () => {
        draft.presentIds = [];
        renderModalContent();
      };
      box.querySelectorAll('[data-att-id]').forEach(btn => {
        btn.onclick = () => {
          const id = btn.dataset.attId;
          if (draft.presentIds.includes(id)) {
            draft.presentIds = draft.presentIds.filter(x => x !== id);
          } else {
            draft.presentIds.push(id);
          }
          renderModalContent();
        };
      });

      box.querySelector('#exp-manage-cats-btn').onclick = () => {
        const name = prompt('Enter new Mess category name (e.g. Eggs, Tea, Gas):');
        if (name && name.trim()) {
          const clean = name.trim();
          if (!MM.state.mess.categories.includes(clean)) {
            MM.state.mess.categories.push(clean);
            MM.saveState({ reRender: false });
            MM.toast(`Category "${clean}" added!`);
          }
          renderModalContent();
        }
      };

      box.querySelectorAll('[data-set-type]').forEach(btn => {
        btn.onclick = () => {
          draft.items[Number(btn.dataset.idx)].type = btn.dataset.setType;
          renderModalContent();
        };
      });
      box.querySelectorAll('[data-del-row]').forEach(btn => {
        btn.onclick = () => {
          draft.items.splice(Number(btn.dataset.delRow), 1);
          renderModalContent();
        };
      });
      box.querySelectorAll('[data-item-cat]').forEach(sel => {
        sel.onchange = (e) => { draft.items[Number(sel.dataset.itemCat)].category = e.target.value; };
      });
      box.querySelectorAll('[data-item-note]').forEach(inp => {
        inp.oninput = (e) => { draft.items[Number(inp.dataset.itemNote)].note = e.target.value; };
      });
      box.querySelectorAll('[data-item-amt]').forEach(inp => {
        inp.oninput = (e) => {
          draft.items[Number(inp.dataset.itemAmt)].amount = e.target.value;
          // Live update preview numbers without losing focus
          updateLivePreviewOnly(box);
        };
      });

      box.querySelector('#exp-add-row-btn').onclick = () => {
        draft.items.push({ type: 'meal', category: MM.state.mess.categories[0] || 'Custom', note: '', amount: '' });
        renderModalContent();
      };

      box.querySelector('#exp-save-btn').onclick = () => {
        const cleanItems = draft.items
          .map(it => ({
            type: it.type === 'grocery' ? 'grocery' : 'meal',
            category: it.category || 'Custom',
            note: (it.note || '').trim(),
            amount: Number(it.amount) || 0
          }))
          .filter(it => it.amount !== 0);

        if (cleanItems.length === 0) {
          MM.toast('Please enter an amount for at least one item.', true);
          return;
        }
        const hasMeal = cleanItems.some(it => it.type === 'meal');
        if (hasMeal && draft.presentIds.length === 0) {
          MM.toast('Select at least 1 present member for Meal expenses.', true);
          return;
        }

        const record = {
          id: draft.id,
          date: draft.date || MM.todayISO(),
          mealType: draft.multiMeal ? (draft.mealType.trim() || 'Dinner') : 'Dinner',
          multiMeal: !!draft.multiMeal,
          presentIds: [...draft.presentIds],
          items: cleanItems,
          createdAt: draft.createdAt || Date.now()
        };

        if (existing) {
          const idx = MM.state.mess.expenses.findIndex(e => e.id === existing.id);
          if (idx !== -1) MM.state.mess.expenses[idx] = record;
          MM.toast('Expense record updated!');
        } else {
          MM.state.mess.expenses.push(record);
          MM.toast('Expense record saved!');
        }

        MM.closeModal();
        MM.saveState();
      };
    };

    const updateLivePreviewOnly = (box) => {
      const presentCount = draft.presentIds.length;
      const totalMembers = members.length || 1;
      let mealSum = 0, grocSum = 0;
      draft.items.forEach(it => {
        const amt = Number(it.amount) || 0;
        if (it.type === 'grocery') grocSum += amt;
        else mealSum += amt;
      });
      const mealHead = presentCount > 0 ? mealSum / presentCount : 0;
      const grocHead = grocSum / totalMembers;
      const preview = box.querySelector('.live-preview-box');
      if (preview) {
        preview.innerHTML = `
          <div class="remaining-label" style="margin-bottom:8px;">LIVE CALCULATION PREVIEW</div>
          <div class="wallet-row" style="margin-bottom:4px;">
            <span>Meal (Present Only)</span>
            <span class="val text-accent">${MM.fmtMoney(mealSum)} ÷ ${presentCount} = ${MM.fmtMoney(mealHead)}/head</span>
          </div>
          <div class="wallet-row" style="margin-bottom:8px;">
            <span>Grocery (All ${totalMembers})</span>
            <span class="val text-blue">${MM.fmtMoney(grocSum)} ÷ ${totalMembers} = ${MM.fmtMoney(grocHead)}/head</span>
          </div>
          <div class="wallet-row" style="border-top:1px solid var(--glass-border);padding-top:8px;font-size:0.82rem;">
            <span>Present pay: <strong class="mono">${MM.fmtMoney(mealHead + grocHead)}</strong></span>
            <span>Absent pay: <strong class="mono">${MM.fmtMoney(grocHead)}</strong></span>
          </div>
          <div style="text-align:center;margin-top:12px;">
            <div class="remaining-label">TOTAL BILL</div>
            <div class="mono" style="font-size:1.7rem;font-weight:800;">${MM.fmtMoney(mealSum + grocSum)}</div>
          </div>
        `;
      }
    };

    renderModalContent();
  },

  /* ---------- Member Add / Rename / Delete Modal ---------- */
  openMemberModal(memberId) {
    const member = memberId ? MM.state.mess.members.find(m => m.id === memberId) : null;
    const html = `
      <div class="modal-header">
        <h3>${member ? 'Edit Member' : 'Add New Member'}</h3>
        <button class="icon-btn" onclick="MM.closeModal()">✕</button>
      </div>
      <div class="form-group">
        <label class="form-label">Member Name</label>
        <input type="text" id="mem-name-inp" class="input" placeholder="e.g. Khaleeq" value="${MM.esc(member ? member.name : '')}" />
      </div>
      ${!member ? `
        <div class="form-group">
          <label class="form-label">Initial Deposit (Optional)</label>
          <input type="number" step="any" id="mem-init-dep" class="input mono" placeholder="0" value="0" />
        </div>
      ` : ''}
      <div class="chip-row" style="margin-top:14px;">
        <button class="btn btn-primary" style="flex:1;" id="mem-save-btn">${member ? 'Save Name' : 'Add Member'}</button>
        ${member ? `<button class="btn btn-danger" id="mem-del-btn">Delete</button>` : ''}
      </div>
    `;
    const box = MM.openModal(html);
    box.querySelector('#mem-name-inp').focus();

    box.querySelector('#mem-save-btn').onclick = () => {
      const name = box.querySelector('#mem-name-inp').value.trim();
      if (!name) return MM.toast('Name cannot be empty.', true);
      if (member) {
        member.name = name;
        MM.toast('Member renamed!');
      } else {
        const newId = MM.uid('m');
        MM.state.mess.members.push({ id: newId, name });
        const initAmt = Number(box.querySelector('#mem-init-dep').value) || 0;
        if (initAmt !== 0) {
          MM.state.mess.deposits.push({
            id: MM.uid('dep'),
            memberId: newId,
            amount: initAmt,
            date: MM.todayISO(),
            note: 'Initial Deposit',
            type: 'deposit'
          });
        }
        MM.toast(`${name} added!`);
      }
      MM.closeModal();
      MM.saveState();
    };

    if (member) {
      box.querySelector('#mem-del-btn').onclick = () => {
        if (MM.state.mess.members.length <= 1) {
          return MM.toast('At least 1 member is required.', true);
        }
        if (!confirm(`Delete "${member.name}" and their deposit records?`)) return;
        MM.state.mess.members = MM.state.mess.members.filter(m => m.id !== member.id);
        MM.state.mess.deposits = MM.state.mess.deposits.filter(d => d.memberId !== member.id);
        MM.closeModal();
        MM.saveState();
        MM.toast('Member removed.');
      };
    }
  },

  /* ---------- Single Member Top-Up or ± Adjust Modal ---------- */
  openSingleTopUpModal(memberId, mode = 'deposit') {
    const member = MM.state.mess.members.find(m => m.id === memberId);
    if (!member) return;
    const isAdj = mode === 'adjustment';

    const html = `
      <div class="modal-header">
        <h3>${isAdj ? `Adjust Balance — ${MM.esc(member.name)}` : `Top Up — ${MM.esc(member.name)}`}</h3>
        <button class="icon-btn" onclick="MM.closeModal()">✕</button>
      </div>
      ${isAdj ? `
        <div class="form-group">
          <label class="form-label">Direction</label>
          <div class="segmented">
            <button type="button" class="segmented-btn active" id="adj-plus-btn">+ Increase Balance</button>
            <button type="button" class="segmented-btn" id="adj-minus-btn">- Decrease Balance</button>
          </div>
        </div>
      ` : ''}
      <div class="form-group">
        <label class="form-label">Amount (${MM.esc(MM.state.settings.currency)})</label>
        <input type="number" step="any" id="topup-amt" class="input mono" placeholder="e.g. 1000" />
      </div>
      <div class="form-group">
        <label class="form-label">Date</label>
        <input type="date" id="topup-date" class="input" value="${MM.todayISO()}" />
      </div>
      <div class="form-group">
        <label class="form-label">Note</label>
        <input type="text" id="topup-note" class="input" placeholder="${isAdj ? 'e.g. Refund / Correction' : 'e.g. Pool Top-Up'}" />
      </div>
      <button class="btn btn-primary btn-full" id="topup-save-btn">Save</button>
    `;
    const box = MM.openModal(html);
    let sign = 1;
    if (isAdj) {
      const plusBtn = box.querySelector('#adj-plus-btn');
      const minusBtn = box.querySelector('#adj-minus-btn');
      plusBtn.onclick = () => { sign = 1; plusBtn.classList.add('active'); minusBtn.classList.remove('active'); };
      minusBtn.onclick = () => { sign = -1; minusBtn.classList.add('active'); plusBtn.classList.remove('active'); };
    }
    box.querySelector('#topup-amt').focus();

    box.querySelector('#topup-save-btn').onclick = () => {
      const rawAmt = Math.abs(Number(box.querySelector('#topup-amt').value) || 0);
      if (rawAmt <= 0) return MM.toast('Enter a valid amount.', true);
      const amount = isAdj ? rawAmt * sign : rawAmt;
      MM.state.mess.deposits.push({
        id: MM.uid('dep'),
        memberId: member.id,
        amount,
        date: box.querySelector('#topup-date').value || MM.todayISO(),
        note: box.querySelector('#topup-note').value.trim() || (isAdj ? 'Balance Adjustment' : 'Top-Up'),
        type: isAdj ? 'adjustment' : 'deposit'
      });
      MM.closeModal();
      MM.saveState();
      MM.toast(`${member.name} updated by ${MM.fmtMoney(amount, true)}`);
    };
  },

  /* ---------- Direct Expense Adjustment (± Meals or Groceries) ---------- */
  openExpenseAdjustmentModal() {
    const members = MM.state.mess.members;
    const html = `
      <div class="modal-header">
        <h3>Adjust Mess Expense (±)</h3>
        <button class="icon-btn" onclick="MM.closeModal()">✕</button>
      </div>
      <div class="form-group">
        <label class="form-label">Expense Type</label>
        <div class="segmented">
          <button type="button" class="segmented-btn active" id="expadj-type-meal">Meal Expense</button>
          <button type="button" class="segmented-btn" id="expadj-type-groc">Grocery Expense</button>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Direction</label>
        <div class="segmented">
          <button type="button" class="segmented-btn active" id="expadj-dir-plus">+ Increase Expense</button>
          <button type="button" class="segmented-btn" id="expadj-dir-minus">- Decrease / Refund Expense</button>
        </div>
      </div>
      <div class="form-group">
        <label class="form-label">Amount (${MM.esc(MM.state.settings.currency)})</label>
        <input type="number" step="any" id="expadj-amt" class="input mono" placeholder="e.g. 500" />
      </div>
      <div class="form-group">
        <label class="form-label">Date</label>
        <input type="date" id="expadj-date" class="input" value="${MM.todayISO()}" />
      </div>
      <div class="form-group">
        <label class="form-label">Note / Reason</label>
        <input type="text" id="expadj-note" class="input" placeholder="e.g. Bill correction / Discount" value="Expense Adjustment" />
      </div>
      <button class="btn btn-primary btn-full" id="expadj-save-btn">Save Expense Adjustment</button>
    `;
    const box = MM.openModal(html);
    let itemType = 'meal';
    let sign = 1;

    const tMeal = box.querySelector('#expadj-type-meal');
    const tGroc = box.querySelector('#expadj-type-groc');
    tMeal.onclick = () => { itemType = 'meal'; tMeal.classList.add('active'); tGroc.classList.remove('active'); };
    tGroc.onclick = () => { itemType = 'grocery'; tGroc.classList.add('active'); tMeal.classList.remove('active'); };

    const dPlus = box.querySelector('#expadj-dir-plus');
    const dMinus = box.querySelector('#expadj-dir-minus');
    dPlus.onclick = () => { sign = 1; dPlus.classList.add('active'); dMinus.classList.remove('active'); };
    dMinus.onclick = () => { sign = -1; dMinus.classList.add('active'); dPlus.classList.remove('active'); };

    box.querySelector('#expadj-amt').focus();
    box.querySelector('#expadj-save-btn').onclick = () => {
      const raw = Math.abs(Number(box.querySelector('#expadj-amt').value) || 0);
      if (raw <= 0) return MM.toast('Enter a valid amount.', true);
      const amount = raw * sign;
      MM.state.mess.expenses.push({
        id: MM.uid('exp'),
        date: box.querySelector('#expadj-date').value || MM.todayISO(),
        mealType: 'Adjustment',
        multiMeal: false,
        presentIds: members.map(m => m.id),
        items: [{
          type: itemType,
          category: 'Adjustment',
          note: box.querySelector('#expadj-note').value.trim() || 'Expense Adjustment',
          amount
        }],
        createdAt: Date.now()
      });
      MM.closeModal();
      MM.saveState();
      MM.toast(`Expense adjusted by ${MM.fmtMoney(amount, true)}`);
    };
  },

  /* ---------- Bulk Top-Up All Members Modal ---------- */
  openBulkTopUpModal(isAdjustment = false) {
    const count = MM.state.mess.members.length;
    const html = `
      <div class="modal-header">
        <h3>Bulk Top-Up / Adjust (All ${count})</h3>
        <button class="icon-btn" onclick="MM.closeModal()">✕</button>
      </div>
      <div class="form-group">
        <label class="form-label">Amount per member (use negative to decrease)</label>
        <input type="number" step="any" id="bulk-amt" class="input mono" placeholder="e.g. 1000" value="1000" />
      </div>
      <div class="form-group">
        <label class="form-label">Date</label>
        <input type="date" id="bulk-date" class="input" value="${MM.todayISO()}" />
      </div>
      <div class="form-group">
        <label class="form-label">Note</label>
        <input type="text" id="bulk-note" class="input" value="Bulk Pool Top-Up" />
      </div>
      <button class="btn btn-primary btn-full" id="bulk-save-btn">Apply to All ${count} Members</button>
    `;
    const box = MM.openModal(html);
    box.querySelector('#bulk-save-btn').onclick = () => {
      const amt = Number(box.querySelector('#bulk-amt').value) || 0;
      if (amt === 0) return MM.toast('Enter a non-zero amount.', true);
      const date = box.querySelector('#bulk-date').value || MM.todayISO();
      const note = box.querySelector('#bulk-note').value.trim() || 'Bulk Top-Up';
      MM.state.mess.members.forEach(m => {
        MM.state.mess.deposits.push({
          id: MM.uid('dep'),
          memberId: m.id,
          amount: amt,
          date,
          note,
          type: amt < 0 ? 'adjustment' : 'deposit'
        });
      });
      MM.closeModal();
      MM.saveState();
      MM.toast(`Applied ${MM.fmtMoney(amt, true)} to all ${count} members!`);
    };
  },

  /* ---------- Editable Deposits & Adjustments History Modal ---------- */
  openDepositsModal() {
    const memberMap = {};
    MM.state.mess.members.forEach(m => { memberMap[m.id] = m.name; });
    const deps = [...MM.state.mess.deposits].reverse();

    const html = `
      <div class="modal-header">
        <h3>All Deposits & Adjustments (${deps.length})</h3>
        <button class="icon-btn" onclick="MM.closeModal()">✕</button>
      </div>
      ${deps.length === 0 ? '<div class="empty-state">No deposits recorded yet.</div>' : deps.map(d => `
        <div class="setting-row">
          <div>
            <strong>${MM.esc(memberMap[d.memberId] || 'Unknown')}</strong>
            <div class="muted small">${MM.fmtDateShort(d.date)} • ${MM.esc(d.note || 'Deposit')}</div>
          </div>
          <div style="display:flex;align-items:center;gap:6px;">
            <span class="mono ${d.amount < 0 ? 'text-danger' : 'text-accent'}" style="font-weight:700;">${MM.fmtMoney(d.amount, true)}</span>
            <button class="icon-btn" data-edit-dep="${d.id}" title="Edit Amount">✏️</button>
            <button class="icon-btn text-danger" data-del-dep="${d.id}" title="Delete">🗑️</button>
          </div>
        </div>
      `).join('')}
    `;
    const box = MM.openModal(html);

    box.querySelectorAll('[data-edit-dep]').forEach(btn => {
      btn.onclick = () => {
        const dep = MM.state.mess.deposits.find(d => d.id === btn.dataset.editDep);
        if (!dep) return;
        const val = prompt(`Edit amount for ${memberMap[dep.memberId] || 'Member'} (negative to deduct):`, dep.amount);
        if (val === null) return;
        const num = Number(val);
        if (isNaN(num)) return MM.toast('Invalid number.', true);
        dep.amount = num;
        MM.saveState();
        this.openDepositsModal();
        MM.toast('Deposit updated!');
      };
    });

    box.querySelectorAll('[data-del-dep]').forEach(btn => {
      btn.onclick = () => {
        if (!confirm('Delete this deposit record?')) return;
        MM.state.mess.deposits = MM.state.mess.deposits.filter(d => d.id !== btn.dataset.delDep);
        MM.saveState();
        this.openDepositsModal();
        MM.toast('Deposit deleted.');
      };
    });
  },

  /* ---------- Separate 8-Friends Mess Quick Copy ---------- */
  copyMessStatus() {
    const s = MM.calcMessSummary();
    const lines = [
      `📊 *8-FRIENDS MESS STATUS* (${MM.todayISO()})`,
      `────────────────────`,
      `💰 Total Pool: ${MM.fmtMoney(s.totalPoolCollected)}`,
      `🧾 Total Expense: ${MM.fmtMoney(s.totalExpense)}`,
      `   • Meals: ${MM.fmtMoney(s.totalMeals)}`,
      `   • Groceries: ${MM.fmtMoney(s.totalGroceries)}`,
      `🏦 Net Remaining: ${MM.fmtMoney(s.netRemaining)}`,
      `────────────────────`,
      `👥 *MEMBER WALLETS:*`
    ];
    s.wallets.forEach(w => {
      const flag = w.remaining < 0 ? ' [DEFICIT]' : '';
      lines.push(`• *${w.name}*: Rem ${MM.fmtMoney(w.remaining)}${flag} (Dep: ${MM.fmtMoney(w.deposited + w.adjustments)} | Meals(${w.mealCount}): -${MM.fmtMoney(w.mealSpent)} | Groc: -${MM.fmtMoney(w.grocerySpent)})`);
    });
    MM.copyText(lines.join('\n'), '8-Friends Mess status copied!');
  },

  copySingleExpense(expId) {
    const exp = MM.state.mess.expenses.find(e => e.id === expId);
    if (!exp) return;
    const members = MM.state.mess.members;
    const map = {};
    members.forEach(m => map[m.id] = m.name);
    let meal = 0, groc = 0;
    const itemLines = (exp.items || []).map(it => {
      const amt = Number(it.amount) || 0;
      if (it.type === 'grocery') groc += amt; else meal += amt;
      return `• [${it.type === 'grocery' ? 'Grocery' : 'Meal'}] ${it.category}${it.note ? ' (' + it.note + ')' : ''}: ${MM.fmtMoney(amt)}`;
    });
    const pres = (exp.presentIds || []).filter(id => map[id]);
    const abs = members.filter(m => !pres.includes(m.id)).map(m => m.name);
    const presPay = (pres.length > 0 ? meal / pres.length : 0) + (members.length > 0 ? groc / members.length : 0);
    const absPay = members.length > 0 ? groc / members.length : 0;

    const text = [
      `🍽️ *MESS BILL — ${MM.fmtDateShort(exp.date)} (${exp.mealType})*`,
      ...itemLines,
      `Total Bill: *${MM.fmtMoney(meal + groc)}*`,
      `Present (${pres.length}): ${MM.fmtMoney(presPay)}/head`,
      `Absent (${abs.length}): ${MM.fmtMoney(absPay)}/head${abs.length ? ' [' + abs.join(', ') + ']' : ''}`
    ].join('\n');

    MM.copyText(text, 'Expense record copied!');
  }
};
