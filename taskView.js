/* js/views/taskView.js — Task Tabs System */

// ⭐ Sicherheits-Check: Verhindert doppelte Deklaration
if (typeof TaskView === 'undefined') {

var TaskView = {

  _tabs: [],
  _activeTabId: null,
  _container: null,
  _initialized: false,

  // ──────────────────────────────────────────────────────────
  // INIT
  // ──────────────────────────────────────────────────────────
  init() {
    if (this._initialized) {
        console.log('📋 TaskView bereits initialisiert');
        return;
    }
    
    if (typeof Tasks === 'undefined') {
      console.warn('⚠️ Tasks noch nicht definiert, warte...');
      setTimeout(() => this.init(), 300);
      return;
    }
    
    this._container = document.getElementById('view-container');
    if (!this._container) {
      console.warn('⚠️ view-container nicht gefunden, warte...');
      setTimeout(() => this.init(), 300);
      return;
    }
    
    this._initialized = true;
    console.log('📋 TaskView initialisiert');
    
    this._loadTabs();
    this.render();
  },

  // ──────────────────────────────────────────────────────────
  // TABS LADEN / SPEICHERN
  // ──────────────────────────────────────────────────────────
  _loadTabs() {
    try {
      const saved = localStorage.getItem('taskTabs');
      if (saved) {
        const parsed = JSON.parse(saved);
        this._tabs = parsed.filter(tab => {
          const task = Tasks.getById(tab.id);
          if (task) {
            tab.task = task;
            return true;
          }
          return false;
        });
        console.log(`📋 ${this._tabs.length} Tabs geladen`);
      }
    } catch (e) {
      this._tabs = [];
    }
  },

  _saveTabs() {
    try {
      const data = this._tabs.map(tab => ({
        id: tab.id,
        title: tab.title
      }));
      localStorage.setItem('taskTabs', JSON.stringify(data));
    } catch (e) {}
  },

  // ──────────────────────────────────────────────────────────
  // TASK ÖFFNEN
  // ──────────────────────────────────────────────────────────
  openTask(taskId) {
    if (typeof Tasks === 'undefined') {
      console.error('❌ Tasks nicht definiert!');
      if (typeof Components !== 'undefined') Components.toast('Tasks nicht verfügbar', 'error');
      return;
    }
    
    console.log('📋 openTask aufgerufen für:', taskId);
    
    const task = Tasks.getById(taskId);
    if (!task) {
      if (typeof Components !== 'undefined') Components.toast('Task nicht gefunden', 'error');
      return;
    }

    const existingTab = this._tabs.find(t => t.id === taskId);
    if (existingTab) {
      this._activeTabId = taskId;
      this.render();
      return;
    }

    this._tabs.push({
      id: taskId,
      title: task.title || 'Unbenannt',
      task: task
    });

    this._activeTabId = taskId;
    this._saveTabs();
    this.render();
    
    if (typeof AppState !== 'undefined') {
      AppState.ui.currentView = 'tasks';
    }
    
    console.log(`✅ Task geöffnet: ${task.title}`);
  },

  // ──────────────────────────────────────────────────────────
  // TAB SCHLIESSEN
  // ──────────────────────────────────────────────────────────
  closeTab(taskId) {
    const index = this._tabs.findIndex(t => t.id === taskId);
    if (index === -1) return;

    this._tabs.splice(index, 1);
    this._saveTabs();

    if (this._activeTabId === taskId) {
      this._activeTabId = this._tabs.length > 0 ? this._tabs[this._tabs.length - 1].id : null;
    }

    if (this._tabs.length === 0) {
      if (typeof AppState !== 'undefined') {
        AppState.ui.currentView = 'kanban';
      }
      if (typeof Render !== 'undefined') {
        Render.refreshView();
      }
      return;
    }

    this.render();
  },

  // ──────────────────────────────────────────────────────────
  // TAB WECHSELN
  // ──────────────────────────────────────────────────────────
  switchTab(taskId) {
    const tab = this._tabs.find(t => t.id === taskId);
    if (!tab) return;
    this._activeTabId = taskId;
    const task = Tasks.getById(taskId);
    if (task) {
      tab.task = task;
      tab.title = task.title || 'Unbenannt';
    }
    this.render();
  },

  // ──────────────────────────────────────────────────────────
  // RENDER
  // ──────────────────────────────────────────────────────────
  render() {
    if (!this._container) {
      this._container = document.getElementById('view-container');
      if (!this._container) return;
    }

    if (this._tabs.length === 0) {
      if (typeof KanbanView !== 'undefined') {
        KanbanView.render();
      }
      return;
    }

    const activeTab = this._tabs.find(t => t.id === this._activeTabId);
    const activeTask = activeTab ? activeTab.task : null;

    let html = `
      <!-- TABS LEISTE -->
      <div class="task-tabs-bar" style="background: var(--surface2); padding: 4px 8px 0 8px; border-bottom: 1px solid var(--border); display: flex; align-items: center; flex-wrap: wrap; gap: 2px; border-radius: 8px 8px 0 0;">
        <div class="task-tabs-container" style="display: flex; align-items: center; flex-wrap: wrap; gap: 2px; flex: 1; overflow-x: auto; padding: 4px 0;">
    `;

    this._tabs.forEach(tab => {
      const isActive = tab.id === this._activeTabId;
      html += `
        <div class="task-tab ${isActive ? 'active' : ''}" 
             data-task-id="${tab.id}"
             onclick="TaskView.switchTab('${tab.id}')"
             style="display: inline-flex; align-items: center; gap: 6px; padding: 6px 12px; border-radius: 6px 6px 0 0; cursor: pointer; background: ${isActive ? 'var(--surface)' : 'var(--surface2)'}; border: 1px solid var(--border); border-bottom: ${isActive ? '2px solid var(--accent)' : 'none'}; font-size: 0.85rem; font-weight: ${isActive ? '600' : '500'}; color: var(--text); transition: all 0.2s; white-space: nowrap; max-width: 200px; overflow: hidden; text-overflow: ellipsis;">
          <span style="overflow: hidden; text-overflow: ellipsis;">${Helpers.escapeHtml(tab.title)}</span>
          <span class="tab-close" onclick="event.stopPropagation(); TaskView.closeTab('${tab.id}')" 
                style="color: var(--text-3); cursor: pointer; font-size: 0.7rem; padding: 0 4px; border-radius: 4px; transition: background 0.2s;"
                onmouseover="this.style.background='var(--danger)'; this.style.color='white'" 
                onmouseout="this.style.background='transparent'; this.style.color='var(--text-3)'">✕</span>
        </div>
      `;
    });

    html += `
          <div class="task-tab-add" onclick="TaskView._showTaskSelector()" 
               style="display: inline-flex; align-items: center; justify-content: center; padding: 6px 10px; border-radius: 6px 6px 0 0; cursor: pointer; background: var(--surface2); border: 1px solid var(--border); color: var(--text-3); font-size: 1rem; transition: background 0.2s;"
               onmouseover="this.style.background='var(--surface)'" 
               onmouseout="this.style.background='var(--surface2)'">+</div>
        </div>
      </div>
    `;

    if (activeTask) {
      html += `
        <div class="task-view-content" style="padding: 16px; background: var(--surface); border-radius: 0 0 8px 8px; border: 1px solid var(--border); border-top: none; overflow: auto; height: calc(100vh - 180px);">
          ${this._renderTaskContent(activeTask)}
        </div>
      `;
    }

    this._container.innerHTML = html;
  },

  // ──────────────────────────────────────────────────────────
  // TASK INHALT RENDERN (VOLLSTÄNDIGE ANSICHT)
  // ──────────────────────────────────────────────────────────
  _renderTaskContent(task) {
    const formatDateValue = (dateValue) => {
      if (!dateValue) return '';
      const d = new Date(dateValue);
      if (isNaN(d.getTime())) return '';
      return dateValue.split('T')[0];
    };

    const formatDisplayDate = (dateValue) => {
      if (!dateValue) return '';
      const d = new Date(dateValue);
      if (isNaN(d.getTime())) return '';
      const day = d.getDate().toString().padStart(2, '0');
      const month = (d.getMonth() + 1).toString().padStart(2, '0');
      const year = d.getFullYear();
      return `${day}.${month}.${year}`;
    };

    // ── Options ──
    const projectOpts = (AppState.projects || []).map(p =>
      `<option value="${p.id}" ${task.projectId === p.id ? 'selected' : ''}>${Helpers.escapeHtml(p.name)}</option>`
    ).join('');

    const statusOptions = Object.entries(CONFIG.STATUSES).map(([key, cfg]) => `
      <option value="${key}" ${task.status === key ? 'selected' : ''}>${cfg.label}</option>
    `).join('');

    const priorityOptions = Object.entries(CONFIG.PRIORITIES).map(([key, cfg]) => `
      <option value="${key}" ${task.priority === key ? 'selected' : ''}>${cfg.label}</option>
    `).join('');

    const shippingStatusOptions = [
      { value: 'inquiry', label: 'INQUIRY', color: '#6B7280' },
      { value: 'booked', label: 'BOOKED', color: '#3B82F6' },
      { value: 'loaded', label: 'LOADED', color: '#F59E0B' },
      { value: 'shipped', label: 'SHIPPED', color: '#10B981' }
    ];

    const shippingStatusHtml = shippingStatusOptions.map(s => `
      <option value="${s.value}" ${task.shippingStatus === s.value ? 'selected' : ''} style="color: ${s.color};">
        ${s.label}
      </option>
    `).join('');

    const currencyOptions = (currentCurrency) => {
      const currencies = ['EUR', 'USD', 'IDR'];
      return currencies.map(c => `
        <option value="${c}" ${currentCurrency === c ? 'selected' : ''}>${c}</option>
      `).join('');
    };

    // ── Subtasks ──
    const subtasks = task.subtasks || [];
    const subtasksHtml = subtasks.map((st, idx) => `
      <div class="detail-subtask-item" data-id="${st.id}" style="display: flex; align-items: center; gap: 6px; padding: 4px 6px; background: var(--surface); border-radius: 4px; border: 1px solid var(--border); margin-bottom: 4px;">
        <input type="checkbox" class="detail-subtask-cb" data-task-id="${task.id}" data-subtask-id="${st.id}" ${st.completed ? 'checked' : ''} onchange="TaskView._onSubtaskToggle(this)" style="width: 16px; height: 16px; cursor: pointer; flex-shrink: 0; accent-color: var(--accent);">
        <span style="font-size: 0.7rem; font-weight: 600; color: var(--text-3); flex-shrink: 0; width: 24px;">${idx + 1}.</span>
        <input type="text" value="${Helpers.escapeHtml(st.title)}" data-task-id="${task.id}" data-subtask-id="${st.id}" onchange="TaskView._updateSubtaskTitle(this)" style="flex: 1; padding: 2px 6px; border: none; background: transparent; color: var(--text); font-size: 0.8rem; min-width: 60px;">
        <input type="date" value="${st.completedDate || ''}" data-task-id="${task.id}" data-subtask-id="${st.id}" onchange="TaskView._updateSubtaskDate(this)" style="width: 100px; padding: 2px 4px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);">
        <button onclick="TaskView._deleteSubtask('${task.id}', '${st.id}')" style="background: none; border: none; color: var(--text-3); cursor: pointer; font-size: 0.75rem; padding: 2px 4px; border-radius: 3px; transition: background 0.2s;" onmouseover="this.style.background='var(--danger)'; this.style.color='white'" onmouseout="this.style.background='transparent'; this.style.color='var(--text-3)'">✕</button>
      </div>
    `).join('') || '<div style="color: var(--text-3); font-size: 0.85rem; padding: 10px;">Keine Subtasks</div>';

    // ── Financials ──
    const fd = task.financialData || {};
    const paymentFields = ['downpayment', 'finalpayment', 'packaging', 'shippingCosts', 'trailCosts', 'warehouse'];
    const paymentLabels = {
      downpayment: 'Downpayment',
      finalpayment: 'Finalpayment',
      packaging: 'Packaging',
      shippingCosts: 'Shipping Costs',
      trailCosts: 'Trail Costs',
      warehouse: 'Warehouse'
    };

    const financialsHtml = paymentFields.map(field => {
      const data = fd[field] || {};
      return `
        <div class="payment-row" style="background: var(--surface); border-radius: 4px; padding: 4px 6px; border: 1px solid var(--border); margin-bottom: 4px;">
          <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3); margin-bottom: 2px;">${paymentLabels[field]}</div>
          <div style="display: flex; gap: 3px; flex-wrap: wrap;">
            <input type="text" id="financial-${field}-amount" value="${this._formatAmountForDisplay(data.amount)}" onchange="TaskView._saveTask('${task.id}')" placeholder="Amount" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
            <select id="financial-${field}-currency" onchange="TaskView._saveTask('${task.id}')" style="width: 45px; padding: 3px 3px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);">
              ${currencyOptions(data.currency || 'EUR')}
            </select>
            <input type="text" id="financial-${field}-invoice" value="${Helpers.escapeHtml(data.invoiceNo || '')}" onchange="TaskView._saveTask('${task.id}')" placeholder="Invoice" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
            <input type="date" id="financial-${field}-date" value="${data.date || ''}" onchange="TaskView._saveTask('${task.id}')" style="width: 85px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);" autocomplete="off">
          </div>
        </div>
      `;
    }).join('');

    // ── Attachments ──
    let attachmentsHtml = '';
    if (task.attachments && task.attachments.length) {
      attachmentsHtml = task.attachments.map(att => {
        return `
          <div class="attachment-item-with-preview" data-id="${att.id}" style="display: flex; align-items: center; gap: 10px; padding: 6px 10px; background: var(--surface); border-radius: 4px; border: 1px solid var(--border); margin-bottom: 4px;">
            <span style="font-size: 1rem;">📎</span>
            <span style="flex: 1; font-size: 0.85rem; color: var(--text-2); word-break: break-all;" title="${Helpers.escapeHtml(att.name)}">${Helpers.escapeHtml(att.name)}</span>
            <span style="font-size: 0.7rem; color: var(--text-3); white-space: nowrap;">${(att.size / 1024).toFixed(0)} KB</span>
            <div style="display: flex; gap: 4px;">
              <button class="icon-btn" onclick="Tasks.downloadAttachment('${att.id}', '${task.id}')" title="Download" style="background: none; border: none; color: var(--text-3); cursor: pointer; font-size: 0.8rem; padding: 2px 4px; border-radius: 3px; transition: background 0.2s;" onmouseover="this.style.background='var(--surface2)'" onmouseout="this.style.background='transparent'">⬇️</button>
              <button class="icon-btn danger-hover" onclick="TaskView._removeAttachment('${att.id}', '${task.id}')" title="Delete" style="background: none; border: none; color: var(--text-3); cursor: pointer; font-size: 0.8rem; padding: 2px 4px; border-radius: 3px; transition: background 0.2s;" onmouseover="this.style.background='var(--danger)'; this.style.color='white'" onmouseout="this.style.background='transparent'; this.style.color='var(--text-3)'">✕</button>
            </div>
          </div>
        `;
      }).join('');
    } else {
      attachmentsHtml = '<div style="color: var(--text-3); font-size: 0.85rem; padding: 10px;">Keine Dateianhänge</div>';
    }

    // ── HTML ──
    return `
      <div class="task-detail-modal" style="max-width: 1600px; margin: 0 auto;">
        
        <!-- Kopfbereich -->
        <div class="detail-header">
          <div class="detail-top-row" style="display: flex; gap: 20px; align-items: flex-end; margin-bottom: 20px;">
            <div style="flex: 2;">
              <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 6px; letter-spacing: 0.04em;">PROJECT NO.</div>
              <input type="text" class="detail-title-input" id="task-title-input" value="${Helpers.escapeHtml(task.title)}" onchange="TaskView._saveTask('${task.id}')" placeholder="Project No." style="width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 1.1rem; font-weight: 500; height: 46px;" autocomplete="off">
            </div>
            <div style="flex: 1;">
              <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 6px; letter-spacing: 0.04em;">START</div>
              <input type="date" id="task-startdate" class="meta-input" value="${formatDateValue(task.startDate)}" onchange="TaskView._saveTask('${task.id}')" style="width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 1.1rem; font-weight: 500; height: 46px;" autocomplete="off">
            </div>
            <div style="flex: 1;">
              <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 6px; letter-spacing: 0.04em;">DEADLINE</div>
              <input type="date" id="task-duedate" class="meta-input" value="${formatDateValue(task.dueDate)}" onchange="TaskView._saveTask('${task.id}')" style="width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 1.1rem; font-weight: 500; height: 46px;" autocomplete="off">
            </div>
            <div style="display: flex; gap: 8px; align-items: end;">
              <div>
                <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 4px; letter-spacing: 0.04em;">STATUS</div>
                <select id="task-status-select" onchange="TaskView._saveTask('${task.id}')" style="width: 100%; padding: 8px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); height: 46px; font-size: 0.9rem;">
                  ${statusOptions}
                </select>
              </div>
              <div>
                <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 4px; letter-spacing: 0.04em;">PRIORITY</div>
                <select id="task-priority-select" onchange="TaskView._saveTask('${task.id}')" style="width: 100%; padding: 8px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); height: 46px; font-size: 0.9rem;">
                  ${priorityOptions}
                </select>
              </div>
            </div>
          </div>
        </div>

        <!-- PORTFOLIO + ORDER DETAILS -->
        <div style="display: grid; grid-template-columns: auto 1fr; gap: 16px; margin-bottom: 20px;">
          <div style="min-width: 180px;">
            <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 4px; letter-spacing: 0.04em;">PORTFOLIO</div>
            <select id="task-project-select" class="detail-project-select" onchange="TaskView._saveTask('${task.id}')" style="width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); height: 46px; font-size: 1.1rem; font-weight: 500;">
              ${projectOpts}
            </select>
          </div>
          <div>
            <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 4px; letter-spacing: 0.04em;">ORDER DETAILS</div>
            <textarea id="task-description" class="detail-description-textarea" rows="2" placeholder="Order details..." onchange="TaskView._saveTask('${task.id}')" style="width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); resize: vertical; font-size: 1.1rem; font-weight: 500; line-height: 1.5; min-height: 46px;" autocomplete="off">${task.description ? Helpers.escapeHtml(task.description) : ''}</textarea>
          </div>
        </div>

        <!-- 3-SPALTEN: SUBTASKS | FINANCIALS | SHIPPING INFO -->
        <div class="detail-three-columns" style="display: grid; grid-template-columns: 1.4fr 1.2fr 1fr; gap: 20px; margin-bottom: 20px;">
          
          <!-- SPALTE 1: SUBTASKS -->
          <div class="detail-col-subtasks" style="background: var(--surface2); border-radius: 8px; padding: 12px; border: 1px solid var(--border); min-height: 200px;">
            <div class="section-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 0.75rem; font-weight: 700; color: var(--text-3); border-bottom: 1px solid var(--border); padding-bottom: 6px;">
              <span>SUBTASKS</span>
              <button onclick="TaskView._addSubtask('${task.id}')" style="background: none; border: 1px solid var(--border); border-radius: 4px; padding: 2px 8px; cursor: pointer; font-size: 0.8rem; color: var(--text-2);">+ Add</button>
            </div>
            <div class="subtasks-list" style="display: flex; flex-direction: column; gap: 4px; max-height: 400px; overflow-y: auto; padding-right: 4px;">
              ${subtasksHtml}
            </div>
          </div>

          <!-- SPALTE 2: PAYMENT & FINANCIALS -->
          <div class="detail-col-payment" style="background: var(--surface2); border-radius: 8px; padding: 12px; border: 1px solid var(--border); min-height: 200px;">
            <div class="section-header" style="font-size: 0.75rem; font-weight: 700; color: var(--text-3); margin-bottom: 8px; border-bottom: 1px solid var(--border); padding-bottom: 6px;">
              <span>PAYMENT & FINANCIALS</span>
            </div>
            <div class="payment-fields" style="display: flex; flex-direction: column; gap: 4px; max-height: 400px; overflow-y: auto; padding-right: 4px;">
              ${financialsHtml}
            </div>
          </div>

          <!-- SPALTE 3: SHIPPING INFO -->
          <div class="detail-col-shipping" style="background: var(--surface2); border-radius: 8px; padding: 12px; border: 1px solid var(--border); min-height: 200px;">
            <div class="section-header" style="font-size: 0.75rem; font-weight: 700; color: var(--text-3); margin-bottom: 8px; border-bottom: 1px solid var(--border); padding-bottom: 6px;">
              <span>SHIPPING INFO</span>
            </div>
            <div class="shipping-fields" style="display: flex; flex-direction: column; gap: 6px; max-height: 400px; overflow-y: auto; padding-right: 4px;">
              <div>
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">Status</div>
                <select id="detail-shipping-status" onchange="TaskView._saveTask('${task.id}')" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: ${task.shippingStatus === 'inquiry' ? '#6B7280' : task.shippingStatus === 'booked' ? '#3B82F6' : task.shippingStatus === 'loaded' ? '#F59E0B' : task.shippingStatus === 'shipped' ? '#10B981' : '#6B7280'}; color: #fff; font-size: 0.75rem; font-weight: 600;">
                  ${shippingStatusHtml}
                </select>
              </div>
              <div>
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">Cost Info (USD)</div>
                <input type="text" id="detail-cost-info" value="${Helpers.escapeHtml(task.costInfo || '')}" onchange="TaskView._saveTask('${task.id}')" placeholder="0.00" autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>
              <div>
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">Booking Ref.</div>
                <input type="text" id="detail-booking-ref" value="${Helpers.escapeHtml(task.bookingRef || '')}" onchange="TaskView._saveTask('${task.id}')" placeholder="Booking Ref." autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>
              <div>
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">BL No.</div>
                <input type="text" id="detail-bl-number" value="${Helpers.escapeHtml(task.blNumber || '')}" onchange="TaskView._saveTask('${task.id}')" placeholder="BL No." autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>
              <div>
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">ETD</div>
                <input type="date" id="detail-etd" value="${formatDateValue(task.etd)}" onchange="TaskView._saveTask('${task.id}')" autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>
              <div>
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">ETA</div>
                <input type="date" id="detail-eta" value="${formatDateValue(task.eta)}" onchange="TaskView._saveTask('${task.id}')" autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>
              <div>
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">Seal No.</div>
                <input type="text" id="detail-seal-nr" value="${Helpers.escapeHtml(task.sealNr || '')}" onchange="TaskView._saveTask('${task.id}')" placeholder="Seal No." autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>
              <div>
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">Container No.</div>
                <input type="text" id="detail-container-nr" value="${Helpers.escapeHtml(task.containerNr || '')}" onchange="TaskView._saveTask('${task.id}')" placeholder="Container No." autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>
              <div>
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">Weight (kg)</div>
                <input type="text" id="detail-weight" value="${task.weight || ''}" onchange="TaskView._saveTask('${task.id}')" placeholder="kg" autocomplete="off" inputmode="numeric" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);" onkeypress="return event.charCode >= 48 && event.charCode <= 57 || event.charCode === 46" oninput="this.value = this.value.replace(/[^0-9.]/g, '')">
              </div>
            </div>
          </div>
        </div>

        <!-- DOCUMENTS (Datei-Upload) -->
        <div style="margin-top: 16px; border-top: 1px solid var(--border); padding-top: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <span style="font-size: 0.75rem; font-weight: 700; color: var(--text-3);">DOCUMENTS</span>
            <button onclick="TaskView._addAttachment('${task.id}')" style="background: none; border: 1px solid var(--border); border-radius: 4px; padding: 4px 12px; cursor: pointer; font-size: 0.7rem; color: var(--text-2); transition: background 0.2s;" onmouseover="this.style.background='var(--surface2)'" onmouseout="this.style.background='transparent'">+ Add File</button>
          </div>
          <div style="display: flex; flex-direction: column; gap: 4px;">
            ${attachmentsHtml}
          </div>
          <input type="file" id="detail-attachment-input" style="display:none" multiple onchange="TaskView._handleAttachmentUpload('${task.id}', this)">
        </div>

        <!-- COMMENTS -->
        <div style="margin-top: 12px;">
          <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-3); margin-bottom: 6px;">COMMENTS</div>
          <textarea id="task-comments-text" rows="3" placeholder="Internal notes, comments..." onchange="TaskView._saveTask('${task.id}')" style="width: 100%; padding: 10px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 0.9rem; resize: vertical; min-height: 60px;" autocomplete="off">${task.commentsText || ''}</textarea>
        </div>

        <!-- ACTIONS -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border);">
          <button onclick="TaskView._deleteTask('${task.id}')" style="background: none; border: 1px solid #EF4444; color: #EF4444; padding: 6px 16px; border-radius: 6px; cursor: pointer;">🗑 Delete</button>
          <div style="display: flex; gap: 8px;">
            <button onclick="TaskView.closeTab('${task.id}')" style="background: none; border: 1px solid var(--border); padding: 6px 16px; border-radius: 6px; cursor: pointer; color: var(--text-2);">Close Tab</button>
            <button onclick="TaskView._saveTask('${task.id}')" style="background: #003366; color: white; border: none; padding: 6px 16px; border-radius: 6px; cursor: pointer;">💾 Save</button>
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; margin-top: 12px; padding-top: 10px; font-size: 0.65rem; color: var(--text-3); border-top: 1px solid var(--border);">
          <span>Created: ${formatDisplayDate(task.createdAt)}</span>
          <span>Updated: ${formatDisplayDate(task.updatedAt)}</span>
        </div>
      </div>
    `;
  },

  // ──────────────────────────────────────────────────────────
  // HELFER FÜR FINANCIALS
  // ──────────────────────────────────────────────────────────
  _formatAmountForDisplay(value) {
    if (!value && value !== 0) return '';
    let num = typeof value === 'number' ? value : parseFloat(String(value).replace(/[€$\s]/g, '').replace(/\./g, '').replace(',', '.'));
    if (isNaN(num)) return '';
    return num.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },

  _parseAmount(value) {
    if (!value && value !== 0) return '';
    let cleaned = String(value).replace(/[€$\s]/g, '').replace(/\./g, '').replace(',', '.');
    let num = parseFloat(cleaned);
    return isNaN(num) ? '' : num;
  },

  // ──────────────────────────────────────────────────────────
  // TASK SPEICHERN
  // ──────────────────────────────────────────────────────────
  _saveTask(taskId) {
    const task = Tasks.getById(taskId);
    if (!task) return;

    const updateData = {
      title: document.getElementById('task-title-input')?.value || task.title,
      description: document.getElementById('task-description')?.value || '',
      status: document.getElementById('task-status-select')?.value || task.status,
      priority: document.getElementById('task-priority-select')?.value || task.priority,
      projectId: document.getElementById('task-project-select')?.value || task.projectId,
      startDate: document.getElementById('task-startdate')?.value || null,
      dueDate: document.getElementById('task-duedate')?.value || null,
      commentsText: document.getElementById('task-comments-text')?.value || '',
      shippingStatus: document.getElementById('detail-shipping-status')?.value || 'inquiry',
      costInfo: document.getElementById('detail-cost-info')?.value || '',
      bookingRef: document.getElementById('detail-booking-ref')?.value || '',
      blNumber: document.getElementById('detail-bl-number')?.value || '',
      etd: document.getElementById('detail-etd')?.value || null,
      eta: document.getElementById('detail-eta')?.value || null,
      sealNr: document.getElementById('detail-seal-nr')?.value || '',
      containerNr: document.getElementById('detail-container-nr')?.value || '',
      weight: document.getElementById('detail-weight')?.value || '',
      financialData: {}
    };

    const fields = ['downpayment', 'finalpayment', 'packaging', 'shippingCosts', 'trailCosts', 'warehouse'];
    fields.forEach(field => {
      updateData.financialData[field] = {
        amount: this._parseAmount(document.getElementById(`financial-${field}-amount`)?.value),
        currency: document.getElementById(`financial-${field}-currency`)?.value || 'EUR',
        date: document.getElementById(`financial-${field}-date`)?.value || null,
        invoiceNo: document.getElementById(`financial-${field}-invoice`)?.value || ''
      };
    });

    // Subtasks
    const subtaskItems = document.querySelectorAll('.detail-subtask-item');
    const updatedSubtasks = [];
    subtaskItems.forEach(item => {
      const cb = item.querySelector('.detail-subtask-cb');
      const titleInput = item.querySelector('input[type="text"]');
      const dateInput = item.querySelector('input[type="date"]');
      const id = item.dataset.id;
      if (titleInput && titleInput.value.trim()) {
        updatedSubtasks.push({
          id: id || generateId('st'),
          title: titleInput.value.trim(),
          completed: cb ? cb.checked : false,
          completedDate: dateInput && dateInput.value ? dateInput.value : null
        });
      }
    });
    updateData.subtasks = updatedSubtasks;

    Tasks.update(taskId, updateData);

    const tab = this._tabs.find(t => t.id === taskId);
    if (tab) {
      tab.title = updateData.title || 'Unbenannt';
      tab.task = Tasks.getById(taskId);
      this._saveTabs();
    }

    if (typeof Components !== 'undefined') Components.toast('✅ Task saved', 'success');
    this.render();
  },

  // ──────────────────────────────────────────────────────────
  // SUBTASK FUNKTIONEN
  // ──────────────────────────────────────────────────────────
  _addSubtask(taskId) {
    const task = Tasks.getById(taskId);
    if (!task) return;
    if (!task.subtasks) task.subtasks = [];
    const newNumber = task.subtasks.length + 1;
    task.subtasks.push({
      id: generateId('st'),
      title: `${newNumber}. New Subtask`,
      completed: false,
      completedDate: null
    });
    Tasks.update(taskId, { subtasks: task.subtasks });
    this.render();
  },

  _deleteSubtask(taskId, subtaskId) {
    const task = Tasks.getById(taskId);
    if (!task || !task.subtasks) return;
    task.subtasks = task.subtasks.filter(s => s.id !== subtaskId);
    task.subtasks.forEach((st, idx) => {
      const titleParts = st.title.split('. ');
      if (titleParts.length > 1) {
        st.title = `${idx + 1}. ${titleParts.slice(1).join('. ')}`;
      } else {
        st.title = `${idx + 1}. ${st.title}`;
      }
    });
    Tasks.update(taskId, { subtasks: task.subtasks });
    this.render();
  },

  _updateSubtaskTitle(input) {
    const taskId = input.dataset.taskId;
    const subtaskId = input.dataset.subtaskId;
    const task = Tasks.getById(taskId);
    if (task && task.subtasks) {
      const subtask = task.subtasks.find(s => s.id === subtaskId);
      if (subtask) {
        subtask.title = input.value;
        Tasks.update(taskId, { subtasks: task.subtasks });
      }
    }
  },

  _updateSubtaskDate(input) {
    const taskId = input.dataset.taskId;
    const subtaskId = input.dataset.subtaskId;
    const task = Tasks.getById(taskId);
    if (task && task.subtasks) {
      const subtask = task.subtasks.find(s => s.id === subtaskId);
      if (subtask) {
        subtask.completedDate = input.value;
        if (input.value) {
          subtask.completed = true;
        } else {
          subtask.completed = false;
        }
        Tasks.update(taskId, { subtasks: task.subtasks });
      }
    }
  },

  _onSubtaskToggle(checkbox) {
    const taskId = checkbox.dataset.taskId;
    const subtaskId = checkbox.dataset.subtaskId;
    const task = Tasks.getById(taskId);
    if (task && task.subtasks) {
      const subtask = task.subtasks.find(s => s.id === subtaskId);
      if (subtask) {
        subtask.completed = checkbox.checked;
        if (checkbox.checked) {
          subtask.completedDate = new Date().toISOString().split('T')[0];
        } else {
          subtask.completedDate = null;
        }
        Tasks.update(taskId, { subtasks: task.subtasks });
      }
    }
  },

  // ──────────────────────────────────────────────────────────
  // ATTACHMENT FUNKTIONEN
  // ──────────────────────────────────────────────────────────
  _addAttachment(taskId) {
    document.getElementById('detail-attachment-input').click();
  },

  async _handleAttachmentUpload(taskId, input) {
    const files = input.files;
    if (!files || files.length === 0) return;

    for (const file of files) {
      if (file.size > 10 * 1024 * 1024) {
        if (typeof Components !== 'undefined') Components.toast(`File ${file.name} is too large (max 10MB)`, 'error');
        continue;
      }
      try {
        await Tasks.addAttachment(taskId, file);
        if (typeof Components !== 'undefined') Components.toast(`✓ ${file.name} added`, 'success');
      } catch (err) {
        if (typeof Components !== 'undefined') Components.toast(`Error with ${file.name}`, 'error');
      }
    }
    input.value = '';
    this.render();
  },

  async _removeAttachment(attachmentId, taskId) {
    if (confirm('Remove this file?')) {
      await Tasks.removeAttachment(attachmentId, taskId);
      this.render();
      if (typeof Components !== 'undefined') Components.toast('File removed', 'info');
    }
  },

  // ──────────────────────────────────────────────────────────
  // TASK LÖSCHEN
  // ──────────────────────────────────────────────────────────
  _deleteTask(taskId) {
    if (confirm('Delete this task?')) {
      Tasks.delete(taskId);
      this.closeTab(taskId);
      if (typeof Components !== 'undefined') Components.toast('Task deleted', 'info');
    }
  },

  // ──────────────────────────────────────────────────────────
  // TASK SELECTOR (für + Button)
  // ──────────────────────────────────────────────────────────
  _showTaskSelector() {
    const allTasks = AppState.tasks || [];
    const openTaskIds = this._tabs.map(t => t.id);
    const availableTasks = allTasks.filter(t => !openTaskIds.includes(t.id));

    if (availableTasks.length === 0) {
      if (typeof Components !== 'undefined') Components.toast('Alle Tasks sind bereits geöffnet', 'info');
      return;
    }

    let selectHtml = availableTasks.map(t => 
      `<div onclick="TaskView.openTask('${t.id}'); Components.closeModal();" 
            style="padding: 10px 14px; cursor: pointer; border-bottom: 1px solid var(--border); background: var(--surface); color: var(--text); transition: background 0.2s; border-radius: 4px;"
            onmouseover="this.style.background='var(--surface2)'" 
            onmouseout="this.style.background='var(--surface)'">
        ${Helpers.escapeHtml(t.title)}
      </div>`
    ).join('');

    if (typeof Components !== 'undefined' && Components.modal) {
      Components.modal('📋 Task öffnen', `
        <div style="max-height: 400px; overflow-y: auto; display: flex; flex-direction: column; gap: 4px;">
          ${selectHtml}
        </div>
      `);
    }
  }

};

// ⭐ TaskView global verfügbar machen
window.TaskView = TaskView;

} // Ende des if (typeof TaskView === 'undefined') Checks

console.log('📋 TaskView geladen (Version mit Sicherheits-Check)');