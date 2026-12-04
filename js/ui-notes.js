/* =========================================================
   MessMate2.0 — Important Details (Notes & Checklists)
   ========================================================= */

window.MM = window.MM || {};

MM.notesUI = {
  search: '',
  tagFilter: 'All',

  render(container) {
    const items = MM.state.notes.items || [];
    const tags = ['All', ...Array.from(new Set(items.map(i => i.tag || 'General')))];

    const filtered = [...items]
      .filter(i => {
        if (this.tagFilter !== 'All' && (i.tag || 'General') !== this.tagFilter) return false;
        if (this.search.trim()) {
          const q = this.search.toLowerCase();
          const inTitle = (i.title || '').toLowerCase().includes(q);
          const inContent = (i.content || '').toLowerCase().includes(q);
          const inChecks = (i.checklist || []).some(c => (c.text || '').toLowerCase().includes(q));
          return inTitle || inContent || inChecks;
        }
        return true;
      })
      .sort((a, b) => (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.updatedAt || 0) - (a.updatedAt || 0));

    container.innerHTML = `
      <div class="section-header" style="margin-top:0;">
        <div>
          <h2>Important Details</h2>
          <p>Notes, checklists, contacts & reminders</p>
        </div>
        <button class="btn btn-primary btn-sm" id="notes-add-btn">+ New Item</button>
      </div>

      <input type="search" id="notes-search" class="input" placeholder="Search notes or checklists..." value="${MM.esc(this.search)}" />

      <div class="sub-tabs">
        ${tags.map(t => `
          <button class="sub-tab-pill ${this.tagFilter === t ? 'active' : ''}" data-ntag="${MM.esc(t)}">${MM.esc(t)}</button>
        `).join('')}
      </div>

      <div class="stat-stack">
        ${filtered.length === 0 ? `
          <div class="glass-card empty-state">
            No matching notes or checklists. Tap <strong>+ New Item</strong> to save important details.
          </div>
        ` : filtered.map(item => {
          const isCheck = item.type === 'checklist';
          const list = item.checklist || [];
          const doneCount = list.filter(x => x.done).length;
          return `
            <div class="glass-card note-card ${item.pinned ? 'pinned' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:flex-start;gap:8px;">
                <div>
                  <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                    ${item.pinned ? '<span title="Pinned">📌</span>' : ''}
                    <strong style="font-size:1rem;">${MM.esc(item.title || 'Untitled')}</strong>
                    <span class="badge badge-blue">${MM.esc(item.tag || 'General')}</span>
                    ${isCheck ? `<span class="badge badge-accent">${doneCount}/${list.length}</span>` : ''}
                  </div>
                </div>
                <div style="display:flex;gap:4px;">
                  <button class="icon-btn" data-pin-note="${item.id}" title="${item.pinned ? 'Unpin' : 'Pin'}">${item.pinned ? '📌' : '📍'}</button>
                  <button class="icon-btn" data-copy-note="${item.id}" title="Copy">📤</button>
                  <button class="icon-btn" data-edit-note="${item.id}" title="Edit">✏️</button>
                  <button class="icon-btn text-danger" data-del-note="${item.id}" title="Delete">🗑️</button>
                </div>
              </div>

              ${!isCheck ? `
                <div style="white-space:pre-wrap;font-size:0.88rem;color:var(--text-secondary);">${MM.esc(item.content || '')}</div>
              ` : `
                <div>
                  ${list.map((c, idx) => `
                    <label class="checklist-item ${c.done ? 'done' : ''}">
                      <input type="checkbox" data-chk-note="${item.id}" data-chk-idx="${idx}" ${c.done ? 'checked' : ''} />
                      <span>${MM.esc(c.text)}</span>
                    </label>
                  `).join('')}
                </div>
              `}
            </div>
          `;
        }).join('')}
      </div>
    `;

    container.querySelector('#notes-add-btn').onclick = () => this.openNoteModal(null);
    const searchEl = container.querySelector('#notes-search');
    searchEl.oninput = (e) => {
      this.search = e.target.value;
      const pos = e.target.selectionStart;
      this.render(container);
      const again = container.querySelector('#notes-search');
      if (again) { again.focus(); again.setSelectionRange(pos, pos); }
    };

    container.querySelectorAll('[data-ntag]').forEach(btn => {
      btn.onclick = () => { this.tagFilter = btn.dataset.ntag; this.render(container); };
    });
    container.querySelectorAll('[data-pin-note]').forEach(btn => {
      btn.onclick = () => {
        const it = MM.state.notes.items.find(x => x.id === btn.dataset.pinNote);
        if (it) { it.pinned = !it.pinned; MM.saveState(); }
      };
    });
    container.querySelectorAll('[data-edit-note]').forEach(btn => {
      btn.onclick = () => this.openNoteModal(btn.dataset.editNote);
    });
    container.querySelectorAll('[data-del-note]').forEach(btn => {
      btn.onclick = () => {
        if (!confirm('Delete this item?')) return;
        MM.state.notes.items = MM.state.notes.items.filter(x => x.id !== btn.dataset.delNote);
        MM.saveState();
        MM.toast('Item deleted.');
      };
    });
    container.querySelectorAll('[data-copy-note]').forEach(btn => {
      btn.onclick = () => {
        const it = MM.state.notes.items.find(x => x.id === btn.dataset.copyNote);
        if (!it) return;
        let txt = `📌 *${it.title}* [${it.tag || 'General'}]\n`;
        if (it.type === 'checklist') {
          txt += (it.checklist || []).map(c => `${c.done ? '☑' : '☐'} ${c.text}`).join('\n');
        } else {
          txt += it.content || '';
        }
        MM.copyText(txt, 'Copied to clipboard!');
      };
    });
    container.querySelectorAll('[data-chk-note]').forEach(inp => {
      inp.onchange = () => {
        const it = MM.state.notes.items.find(x => x.id === inp.dataset.chkNote);
        if (it && it.checklist && it.checklist[Number(inp.dataset.chkIdx)]) {
          it.checklist[Number(inp.dataset.chkIdx)].done = inp.checked;
          it.updatedAt = Date.now();
          MM.saveState();
        }
      };
    });
  },

  openNoteModal(noteId = null) {
    const existing = noteId ? MM.state.notes.items.find(x => x.id === noteId) : null;
    const draft = existing ? JSON.parse(JSON.stringify(existing)) : {
      id: MM.uid('note'),
      title: '',
      type: 'note',
      content: '',
      checklist: [{ text: '', done: false }],
      tag: 'General',
      pinned: false,
      updatedAt: Date.now()
    };
    if (!Array.isArray(draft.checklist) || draft.checklist.length === 0) {
      draft.checklist = [{ text: '', done: false }];
    }

    const renderForm = () => {
      const html = `
        <div class="modal-header">
          <h3>${existing ? 'Edit Important Detail' : 'New Important Detail'}</h3>
          <button class="icon-btn" onclick="MM.closeModal()">✕</button>
        </div>

        <div class="form-group">
          <label class="form-label">Type</label>
          <div class="segmented">
            <button type="button" class="segmented-btn ${draft.type === 'note' ? 'active' : ''}" id="nt-type-note">📝 Note</button>
            <button type="button" class="segmented-btn ${draft.type === 'checklist' ? 'active' : ''}" id="nt-type-chk">☑️ Checklist</button>
          </div>
        </div>

        <div class="form-group">
          <label class="form-label">Title</label>
          <input type="text" id="nt-title" class="input" placeholder="e.g. Bank IBAN, Bills, Grocery List" value="${MM.esc(draft.title)}" />
        </div>

        <div class="form-group">
          <label class="form-label">Tag / Category</label>
          <input type="text" id="nt-tag" class="input" placeholder="General, Bank, House, Work" value="${MM.esc(draft.tag || 'General')}" />
        </div>

        ${draft.type === 'note' ? `
          <div class="form-group">
            <label class="form-label">Details</label>
            <textarea id="nt-content" class="textarea" rows="5" placeholder="Write important details here...">${MM.esc(draft.content || '')}</textarea>
          </div>
        ` : `
          <div class="form-group">
            <label class="form-label">Checklist Items</label>
            <div id="nt-chk-list">
              ${draft.checklist.map((c, idx) => `
                <div style="display:flex;gap:6px;margin-bottom:6px;">
                  <input type="text" class="input" data-chk-txt="${idx}" placeholder="Item ${idx + 1}" value="${MM.esc(c.text)}" />
                  ${draft.checklist.length > 1 ? `<button type="button" class="icon-btn text-danger" data-chk-del="${idx}">✕</button>` : ''}
                </div>
              `).join('')}
            </div>
            <button type="button" class="btn btn-sm btn-soft-accent" id="nt-chk-add">+ Add Item</button>
          </div>
        `}

        <button class="btn btn-primary btn-full" id="nt-save-btn">✓ Save</button>
      `;

      const box = MM.openModal(html);

      box.querySelector('#nt-type-note').onclick = () => { draft.type = 'note'; renderForm(); };
      box.querySelector('#nt-type-chk').onclick = () => { draft.type = 'checklist'; renderForm(); };
      box.querySelector('#nt-title').oninput = (e) => { draft.title = e.target.value; };
      box.querySelector('#nt-tag').oninput = (e) => { draft.tag = e.target.value; };

      const contentEl = box.querySelector('#nt-content');
      if (contentEl) contentEl.oninput = (e) => { draft.content = e.target.value; };

      box.querySelectorAll('[data-chk-txt]').forEach(inp => {
        inp.oninput = (e) => { draft.checklist[Number(inp.dataset.chkTxt)].text = e.target.value; };
      });
      box.querySelectorAll('[data-chk-del]').forEach(btn => {
        btn.onclick = () => { draft.checklist.splice(Number(btn.dataset.chkDel), 1); renderForm(); };
      });
      const addChk = box.querySelector('#nt-chk-add');
      if (addChk) addChk.onclick = () => { draft.checklist.push({ text: '', done: false }); renderForm(); };

      box.querySelector('#nt-save-btn').onclick = () => {
        if (!draft.title.trim()) return MM.toast('Please enter a title.', true);
        draft.title = draft.title.trim();
        draft.tag = (draft.tag || 'General').trim() || 'General';
        draft.updatedAt = Date.now();
        if (draft.type === 'checklist') {
          draft.checklist = draft.checklist.filter(c => c.text.trim() !== '');
        }
        if (existing) {
          const idx = MM.state.notes.items.findIndex(x => x.id === existing.id);
          if (idx !== -1) MM.state.notes.items[idx] = draft;
          MM.toast('Updated!');
        } else {
          MM.state.notes.items.push(draft);
          MM.toast('Saved!');
        }
        MM.closeModal();
        MM.saveState();
      };
    };

    renderForm();
  }
};
