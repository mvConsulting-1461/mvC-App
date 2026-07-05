/* js/views/taskTabs.js — DELETE FIXED (mit Event-Listener) */

var TaskTabs = {

  _tabs: [],
  _activeTabId: null,
  _container: null,
  _tabsBar: null,
  _initialized: false,

  init() {
    if (this._initialized) {
      console.log('📋 TaskTabs bereits initialisiert');
      return;
    }

    this._container = document.getElementById('view-container');
    if (!this._container) {
      console.warn('⚠️ view-container nicht gefunden');
      setTimeout(() => this.init(), 300);
      return;
    }

    this._tabsBar = document.getElementById('tabs-container');
    if (!this._tabsBar) {
      this._createTabsContainer();
    }

    this._initialized = true;
    console.log('📋 TaskTabs initialisiert (DELETE FIXED)');

    this._loadTabs();
    this.render();
  },

  _createTabsContainer() {
    const container = document.createElement('div');
    container.id = 'tabs-container';
    container.style.cssText = `
      display: none;
      position: sticky;
      top: 0;
      z-index: 100;
      background: var(--surface);
      border-bottom: 1px solid var(--border);
      padding: 4px 8px 0 8px;
    `;
    
    const viewContainer = document.getElementById('view-container');
    if (viewContainer) {
      viewContainer.parentNode.insertBefore(container, viewContainer);
    }
    
    this._tabsBar = container;
    console.log('✅ Tabs-Container erstellt');
  },

  _loadTabs() {
    try {
      const saved = localStorage.getItem('taskTabs');
      if (saved) {
        const parsed = JSON.parse(saved);
        this._tabs = parsed.filter(tab => {
          const task = this._getTaskById(tab.id);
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

  _getTaskById(taskId) {
    if (typeof AppState !== 'undefined' && AppState.tasks) {
      return AppState.tasks.find(t => t.id === taskId);
    }
    if (typeof Tasks !== 'undefined' && Tasks.getById) {
      return Tasks.getById(taskId);
    }
    return null;
  },

  _updateTask(taskId, data) {
    console.log('💾 _updateTask aufgerufen für:', taskId, data);
    
    let saved = false;
    if (typeof AppState !== 'undefined' && AppState.tasks) {
      const index = AppState.tasks.findIndex(t => t.id === taskId);
      if (index !== -1) {
        AppState.tasks[index] = { ...AppState.tasks[index], ...data };
        saved = true;
        console.log('✅ Task in AppState.tasks aktualisiert');
      }
    }
    
    if (!saved && typeof Tasks !== 'undefined' && Tasks.update) {
      try {
        Tasks.update(taskId, data);
        saved = true;
        console.log('✅ Task via Tasks.update aktualisiert');
      } catch (e) {
        console.warn('Tasks.update fehlgeschlagen:', e);
      }
    }
    
    if (!saved && typeof Tasks !== 'undefined' && Tasks.save) {
      try {
        Tasks.save(taskId, data);
        saved = true;
        console.log('✅ Task via Tasks.save aktualisiert');
      } catch (e) {
        console.warn('Tasks.save fehlgeschlagen:', e);
      }
    }

    if (saved) {
      if (typeof DB !== 'undefined' && DB.saveAll) {
        DB.saveAll().catch(err => console.warn('DB save error:', err));
      }
      if (typeof App !== 'undefined' && App.scheduleSave) {
        App.scheduleSave();
      }
      if (typeof Tasks !== 'undefined' && Tasks._forceSave) {
        Tasks._forceSave();
      }
    }
    return saved;
  },

  openTask(taskId) {
    console.log('📋 openTask aufgerufen für:', taskId);

    const task = this._getTaskById(taskId);
    if (!task) {
      Components.toast('Task nicht gefunden', 'error');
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

    console.log(`✅ Task geöffnet: ${task.title}`);
  },

  closeTab(taskId) {
    const index = this._tabs.findIndex(t => t.id === taskId);
    if (index === -1) return;

    this._tabs.splice(index, 1);
    this._saveTabs();

    if (this._activeTabId === taskId) {
      this._activeTabId = this._tabs.length > 0 ? this._tabs[this._tabs.length - 1].id : null;
    }

    if (this._tabs.length === 0) {
      if (this._tabsBar) {
        this._tabsBar.style.display = 'none';
      }
      if (typeof KanbanView !== 'undefined') {
        KanbanView.render();
      }
      return;
    }

    this.render();
  },

  switchTab(taskId) {
    const tab = this._tabs.find(t => t.id === taskId);
    if (!tab) return;
    this._activeTabId = taskId;
    const task = this._getTaskById(taskId);
    if (task) {
      tab.task = task;
      tab.title = task.title || 'Unbenannt';
    }
    this.render();
  },

  render() {
    if (!this._tabsBar) {
      this._createTabsContainer();
    }

    if (this._tabs.length === 0) {
      if (this._tabsBar) {
        this._tabsBar.style.display = 'none';
      }
      if (typeof KanbanView !== 'undefined') {
        KanbanView.render();
      }
      return;
    }

    if (this._tabsBar) {
      this._tabsBar.style.display = 'block';
    }

    let tabsHtml = `
      <div class="chrome-tabs" style="display: flex; align-items: center; gap: 2px; flex-wrap: nowrap; overflow-x: auto; min-height: 40px; padding: 2px 0;">
    `;

    this._tabs.forEach(tab => {
      const isActive = tab.id === this._activeTabId;
      tabsHtml += `
        <div class="chrome-tab ${isActive ? 'active' : ''}" 
             data-task-id="${tab.id}"
             onclick="TaskTabs.switchTab('${tab.id}')"
             style="display: inline-flex; align-items: center; gap: 6px; padding: 6px 14px; border-radius: 8px 8px 0 0; cursor: pointer; background: ${isActive ? 'var(--surface)' : 'var(--surface2)'}; border: 1px solid var(--border); border-bottom: ${isActive ? '2px solid var(--accent)' : 'none'}; font-size: 0.8rem; font-weight: ${isActive ? '600' : '400'}; color: var(--text); transition: all 0.15s; white-space: nowrap; max-width: 200px; min-width: 80px; flex-shrink: 0; position: relative;">
          <span style="overflow: hidden; text-overflow: ellipsis;">${Helpers.escapeHtml(tab.title)}</span>
          <span class="tab-close" onclick="event.stopPropagation(); TaskTabs.closeTab('${tab.id}')" 
                style="color: var(--text-3); cursor: pointer; font-size: 0.65rem; padding: 0 4px; border-radius: 4px; transition: background 0.2s;"
                onmouseover="this.style.background='var(--danger)'; this.style.color='white'" 
                onmouseout="this.style.background='transparent'; this.style.color='var(--text-3)'">✕</span>
          ${isActive ? `<span style="position: absolute; bottom: -2px; left: 0; right: 0; height: 2px; background: var(--accent); border-radius: 2px;"></span>` : ''}
        </div>
      `;
    });

    tabsHtml += `
        <div class="chrome-tab-add" onclick="TaskTabs._showTaskSelector()" 
             style="display: inline-flex; align-items: center; justify-content: center; padding: 6px 12px; border-radius: 8px 8px 0 0; cursor: pointer; background: var(--surface2); border: 1px solid var(--border); color: var(--text-3); font-size: 1rem; transition: background 0.2s; flex-shrink: 0; min-width: 32px;"
             onmouseover="this.style.background='var(--surface)'" 
             onmouseout="this.style.background='var(--surface2)'">+</div>
        <div style="flex: 1; min-width: 20px;"></div>
      </div>
    `;

    this._tabsBar.innerHTML = tabsHtml;

    const activeTab = this._tabs.find(t => t.id === this._activeTabId);
    const activeTask = activeTab ? activeTab.task : null;

    if (activeTask) {
      this._container.innerHTML = this._renderTaskContent(activeTask);
      
      const taskId = activeTask.id;
      
      // ─── SAVE BUTTON ───
      const saveBtn = document.getElementById(`save-task-btn-${taskId}`);
      if (saveBtn) {
        const newSaveBtn = saveBtn.cloneNode(true);
        saveBtn.parentNode.replaceChild(newSaveBtn, saveBtn);
        newSaveBtn.addEventListener('click', function(e) {
          e.preventDefault();
          e.stopPropagation();
          console.log('🖱️ Save-Button geklickt für Task:', taskId);
          TaskTabs._saveTask(taskId);
        });
        console.log('✅ Save-Button Event-Listener hinzugefügt');
      }
      
      // ─── DELETE BUTTON ───
      const deleteBtn = document.getElementById(`delete-task-btn-${taskId}`);
      if (deleteBtn) {
        const newDeleteBtn = deleteBtn.cloneNode(true);
        deleteBtn.parentNode.replaceChild(newDeleteBtn, deleteBtn);
        newDeleteBtn.addEventListener('click', function(e) {
          e.preventDefault();
          e.stopPropagation();
          console.log('🗑️ Delete-Button geklickt für Task:', taskId);
          TaskTabs._deleteTask(taskId);
        });
        console.log('✅ Delete-Button Event-Listener hinzugefügt');
      }
    }
  },

  // ─── MOBILE CHECK ───
  _isMobile() {
    return window.innerWidth <= 768;
  },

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

    const isMobile = this._isMobile();

    // ─── STATUS OPTIONS MIT FARBE ───
    const statusOptions = Object.entries(CONFIG.STATUSES).map(([key, cfg]) => `
      <option value="${key}" ${task.status === key ? 'selected' : ''} style="background-color: ${cfg.color}; color: #fff; font-weight: 600;">
        ${cfg.label}
      </option>
    `).join('');

    // ─── PRIORITY OPTIONS MIT FARBE ───
    const priorityOptions = Object.entries(CONFIG.PRIORITIES).map(([key, cfg]) => `
      <option value="${key}" ${task.priority === key ? 'selected' : ''} style="background-color: ${cfg.color}; color: #fff; font-weight: 600;">
        ${cfg.label}
      </option>
    `).join('');

    // ─── SHIPPING STATUS OPTIONS MIT FARBE ───
    const shippingStatusOptions = [
      { value: 'inquiry', label: 'INQUIRY', color: '#6B7280' },
      { value: 'booked', label: 'BOOKED', color: '#3B82F6' },
      { value: 'loaded', label: 'LOADED', color: '#F59E0B' },
      { value: 'shipped', label: 'SHIPPED', color: '#10B981' }
    ];

    const getStatusColor = (status) => {
      const found = shippingStatusOptions.find(s => s.value === status);
      return found ? found.color : '#6B7280';
    };

    const shippingStatusHtml = shippingStatusOptions.map(s => `
      <option value="${s.value}" ${task.shippingStatus === s.value ? 'selected' : ''} style="background-color: ${s.color}; color: #fff; font-weight: 600;">
        ${s.label}
      </option>
    `).join('');

    const currentStatusCfg = CONFIG.STATUSES[task.status] || CONFIG.STATUSES.todo;
    const currentPriorityCfg = CONFIG.PRIORITIES[task.priority] || CONFIG.PRIORITIES.medium;
    const currentShippingColor = getStatusColor(task.shippingStatus);

    const currencyOptions = (currentCurrency) => {
      const currencies = ['EUR', 'USD', 'IDR'];
      return currencies.map(c => `
        <option value="${c}" ${currentCurrency === c ? 'selected' : ''}>${c}</option>
      `).join('');
    };

    // ─── SUBTASKS ───
    const subtasks = task.subtasks || [];
    const subtasksHtml = subtasks.map((st, idx) => `
      <div style="display: flex; align-items: center; gap: 10px; padding: 8px 4px; border-bottom: 1px solid var(--border-light);">
        <input type="checkbox" data-task-id="${task.id}" data-subtask-id="${st.id}" ${st.completed ? 'checked' : ''} onchange="TaskTabs._onSubtaskToggle(this)" style="width: 18px; height: 18px; cursor: pointer; flex-shrink: 0; accent-color: var(--accent);">
        <span style="font-size: 0.9rem; font-weight: 600; color: #FFFFFF; flex-shrink: 0; width: 28px;">${idx + 1}.</span>
        <input type="text" value="${Helpers.escapeHtml(st.title)}" data-task-id="${task.id}" data-subtask-id="${st.id}" onchange="TaskTabs._updateSubtaskTitle(this)" style="flex: 1; padding: 4px 6px; border: none; background: transparent; color: #FFFFFF; font-size: 0.9rem; min-width: 40px;">
        <input type="date" value="${st.completedDate || ''}" data-task-id="${task.id}" data-subtask-id="${st.id}" onchange="TaskTabs._updateSubtaskDate(this)" style="width: 110px; padding: 4px 6px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; color: #FFFFFF;">
        <button onclick="TaskTabs._deleteSubtask('${task.id}', '${st.id}')" style="background: none; border: none; color: var(--text-3); cursor: pointer; font-size: 0.85rem; padding: 2px 6px; border-radius: 4px; transition: background 0.2s;" onmouseover="this.style.background='var(--danger)'; this.style.color='white'" onmouseout="this.style.background='transparent'; this.style.color='var(--text-3)'">✕</button>
      </div>
    `).join('') || '<div style="color: #FFFFFF; font-size: 0.9rem; padding: 12px 0;">Keine Subtasks</div>';

    const subtasksWithAddButton = `
      ${subtasksHtml}
      <div style="display: flex; justify-content: flex-end; padding: 6px 0; margin-top: 2px;">
        <button onclick="TaskTabs._addSubtask('${task.id}')" style="background: none; border: 1px solid var(--border); border-radius: 4px; padding: 4px 14px; cursor: pointer; font-size: 0.85rem; color: #FFFFFF;">+ Add</button>
      </div>
    `;

    // ─── FINANCIALS ───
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
        <div style="padding: 6px 0; border-bottom: 1px solid var(--border-light);">
          <div style="font-size: 0.8rem; font-weight: 600; color: #FFFFFF; margin-bottom: 3px;">${paymentLabels[field]}</div>
          <div style="display: flex; gap: 4px; flex-wrap: wrap;">
            <input type="text" id="financial-${field}-amount" value="${this._formatAmountForDisplay(data.amount)}" onchange="TaskTabs._saveTask('${task.id}')" placeholder="Amount" style="flex: 1; min-width: 50px; padding: 6px 8px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; color: #FFFFFF; height: 34px;" autocomplete="off">
            <select id="financial-${field}-currency" onchange="TaskTabs._saveTask('${task.id}')" style="width: 55px; padding: 6px 4px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem; color: #FFFFFF; height: 34px;">
              ${currencyOptions(data.currency || 'EUR')}
            </select>
            <input type="text" id="financial-${field}-invoice" value="${Helpers.escapeHtml(data.invoiceNo || '')}" onchange="TaskTabs._saveTask('${task.id}')" placeholder="Invoice" style="flex: 1; min-width: 60px; padding: 6px 8px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; color: #FFFFFF; height: 34px;" autocomplete="off">
            <input type="date" id="financial-${field}-date" value="${data.date || ''}" onchange="TaskTabs._saveTask('${task.id}')" style="width: 120px; padding: 6px 8px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; color: #FFFFFF; height: 34px;" autocomplete="off">
          </div>
        </div>
      `;
    }).join('');

    // ─── SHIPPING INFO ───
    const shippingHtml = `
      <div style="padding: 4px 0; border-bottom: 1px solid var(--border-light);">
        <div style="font-size: 0.8rem; font-weight: 600; color: #FFFFFF; margin-bottom: 3px;">Status</div>
        <select id="detail-shipping-status" 
                onchange="TaskTabs._saveTask('${task.id}'); var select = this; var color = select.options[select.selectedIndex].style.backgroundColor; select.style.backgroundColor = color; select.style.color = '#fff';" 
                style="width: 100%; padding: 6px 10px; border-radius: 4px; border: 1px solid var(--border); background: ${currentShippingColor}; color: #fff; font-size: 0.85rem; font-weight: 600; height: 34px; appearance: auto; -webkit-appearance: auto;">
          ${shippingStatusHtml}
        </select>
      </div>

      <div style="padding: 4px 0; border-bottom: 1px solid var(--border-light);">
        <div style="font-size: 0.8rem; font-weight: 600; color: #FFFFFF; margin-bottom: 3px;">Cost Info (USD)</div>
        <input type="text" id="detail-cost-info" value="${Helpers.escapeHtml(task.costInfo || '')}" onchange="TaskTabs._saveTask('${task.id}')" placeholder="0.00" autocomplete="off" style="width: 100%; padding: 6px 10px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; color: #FFFFFF; height: 34px;">
      </div>

      <div style="padding: 4px 0; border-bottom: 1px solid var(--border-light);">
        <div style="font-size: 0.8rem; font-weight: 600; color: #FFFFFF; margin-bottom: 3px;">Booking Ref.</div>
        <input type="text" id="detail-booking-ref" value="${Helpers.escapeHtml(task.bookingRef || '')}" onchange="TaskTabs._saveTask('${task.id}')" placeholder="Booking Ref." autocomplete="off" style="width: 100%; padding: 6px 10px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; color: #FFFFFF; height: 34px;">
      </div>

      <div style="padding: 4px 0; border-bottom: 1px solid var(--border-light);">
        <div style="font-size: 0.8rem; font-weight: 600; color: #FFFFFF; margin-bottom: 3px;">BL No.</div>
        <input type="text" id="detail-bl-number" value="${Helpers.escapeHtml(task.blNumber || '')}" onchange="TaskTabs._saveTask('${task.id}')" placeholder="BL No." autocomplete="off" style="width: 100%; padding: 6px 10px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; color: #FFFFFF; height: 34px;">
      </div>

      <div style="padding: 4px 0; border-bottom: 1px solid var(--border-light);">
        <div style="font-size: 0.8rem; font-weight: 600; color: #FFFFFF; margin-bottom: 3px;">ETD</div>
        <input type="date" id="detail-etd" value="${formatDateValue(task.etd)}" onchange="TaskTabs._saveTask('${task.id}')" autocomplete="off" style="width: 100%; padding: 6px 10px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; color: #FFFFFF; height: 34px;">
      </div>

      <div style="padding: 4px 0; border-bottom: 1px solid var(--border-light);">
        <div style="font-size: 0.8rem; font-weight: 600; color: #FFFFFF; margin-bottom: 3px;">ETA</div>
        <input type="date" id="detail-eta" value="${formatDateValue(task.eta)}" onchange="TaskTabs._saveTask('${task.id}')" autocomplete="off" style="width: 100%; padding: 6px 10px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; color: #FFFFFF; height: 34px;">
      </div>

      <div style="padding: 4px 0; border-bottom: 1px solid var(--border-light);">
        <div style="font-size: 0.8rem; font-weight: 600; color: #FFFFFF; margin-bottom: 3px;">Seal No.</div>
        <input type="text" id="detail-seal-nr" value="${Helpers.escapeHtml(task.sealNr || '')}" onchange="TaskTabs._saveTask('${task.id}')" placeholder="Seal No." autocomplete="off" style="width: 100%; padding: 6px 10px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; color: #FFFFFF; height: 34px;">
      </div>

      <div style="padding: 4px 0; border-bottom: 1px solid var(--border-light);">
        <div style="font-size: 0.8rem; font-weight: 600; color: #FFFFFF; margin-bottom: 3px;">Container No.</div>
        <input type="text" id="detail-container-nr" value="${Helpers.escapeHtml(task.containerNr || '')}" onchange="TaskTabs._saveTask('${task.id}')" placeholder="Container No." autocomplete="off" style="width: 100%; padding: 6px 10px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; color: #FFFFFF; height: 34px;">
      </div>

      <div style="padding: 4px 0;">
        <div style="font-size: 0.8rem; font-weight: 600; color: #FFFFFF; margin-bottom: 3px;">Weight (kg)</div>
        <input type="text" id="detail-weight" value="${task.weight || ''}" onchange="TaskTabs._saveTask('${task.id}')" placeholder="kg" autocomplete="off" inputmode="numeric" style="width: 100%; padding: 6px 10px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; color: #FFFFFF; height: 34px;" onkeypress="return event.charCode >= 48 && event.charCode <= 57 || event.charCode === 46" oninput="this.value = this.value.replace(/[^0-9.]/g, '')">
      </div>
    `;

    // ─── ATTACHMENTS ───
    let attachmentsHtml = '';
    if (task.attachments && task.attachments.length) {
      attachmentsHtml = task.attachments.map(att => {
        return `
          <div style="display: flex; align-items: center; gap: 10px; padding: 4px 8px; border-bottom: 1px solid var(--border-light);">
            <span style="font-size: 0.9rem; color: #FFFFFF;">📎</span>
            <span style="flex: 1; font-size: 0.8rem; color: #FFFFFF; word-break: break-all;" title="${Helpers.escapeHtml(att.name)}">${Helpers.escapeHtml(att.name)}</span>
            <span style="font-size: 0.65rem; color: var(--text-3); white-space: nowrap;">${(att.size / 1024).toFixed(0)} KB</span>
            <div style="display: flex; gap: 3px;">
              <button onclick="Tasks.downloadAttachment('${att.id}', '${task.id}')" title="Download" style="background: none; border: none; color: #FFFFFF; cursor: pointer; font-size: 0.75rem; padding: 2px 4px; border-radius: 4px; transition: background 0.2s;" onmouseover="this.style.background='var(--surface2)'" onmouseout="this.style.background='transparent'">⬇️</button>
              <button onclick="TaskTabs._removeAttachment('${att.id}', '${task.id}')" title="Delete" style="background: none; border: none; color: #FFFFFF; cursor: pointer; font-size: 0.75rem; padding: 2px 4px; border-radius: 4px; transition: background 0.2s;" onmouseover="this.style.background='var(--danger)'; this.style.color='white'" onmouseout="this.style.background='transparent'; this.style.color='#FFFFFF'">✕</button>
            </div>
          </div>
        `;
      }).join('');
    } else {
      attachmentsHtml = '<div style="color: #FFFFFF; font-size: 0.9rem; padding: 8px 0;">Keine Dateianhänge</div>';
    }

    const orderDetailsValue = task.description ? Helpers.escapeHtml(task.description) : '';
    const currentStatusColor = getStatusColor(task.shippingStatus);

    // ─── OBERZEILE: Desktop = 6 Spalten, Mobile = 1 Spalte ───
    const headerColumns = isMobile ? '1fr' : '1.5fr 2fr 0.8fr 0.8fr 1fr 1fr';
    const headerGap = isMobile ? '12px' : '16px';

    // ─── SPALTEN-LAYOUT: Desktop = 3 Spalten, Mobile = 1 Spalte ───
    const gridColumns = isMobile ? '1fr' : '1.4fr 1.2fr 1fr';
    const gridGap = isMobile ? '16px' : '20px';

    return `
      <!-- ═══ OBERZEILE ═══ -->
      <div style="display: grid; grid-template-columns: ${headerColumns}; gap: ${headerGap}; align-items: start; margin-bottom: 20px;">
        
        <!-- PROJECT NO. -->
        <div>
          <div style="font-size: ${isMobile ? '0.85rem' : '1rem'}; font-weight: 700; color: #FFFFFF; margin-bottom: 4px; letter-spacing: 0.04em;">PROJECT NO.</div>
          <input type="text" id="task-title-input" value="${Helpers.escapeHtml(task.title)}" onchange="TaskTabs._saveTask('${task.id}')" placeholder="Project No." style="width: 100%; padding: ${isMobile ? '10px 12px' : '12px 14px'}; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: #FFFFFF; font-size: ${isMobile ? '1rem' : '1.2rem'}; font-weight: 500; height: ${isMobile ? '44px' : '48px'};" autocomplete="off">
        </div>
        
        <!-- ORDER DETAILS -->
        <div>
          <div style="font-size: ${isMobile ? '0.85rem' : '1rem'}; font-weight: 700; color: #FFFFFF; margin-bottom: 4px; letter-spacing: 0.04em;">ORDER DETAILS</div>
          <textarea id="task-description" onchange="TaskTabs._saveTask('${task.id}')" placeholder="Order details..." style="width: 100%; padding: ${isMobile ? '10px 12px' : '12px 14px'}; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: #FFFFFF; font-size: ${isMobile ? '1rem' : '1.2rem'}; font-weight: 500; min-height: ${isMobile ? '44px' : '48px'}; resize: vertical; overflow: hidden; box-sizing: border-box; line-height: 1.5;" autocomplete="off" rows="1" oninput="this.style.height = 'auto'; this.style.height = this.scrollHeight + 'px';">${orderDetailsValue}</textarea>
        </div>
        
        <!-- START -->
        <div>
          <div style="font-size: ${isMobile ? '0.85rem' : '1rem'}; font-weight: 700; color: #FFFFFF; margin-bottom: 4px; letter-spacing: 0.04em;">START</div>
          <input type="date" id="task-startdate" value="${formatDateValue(task.startDate)}" onchange="TaskTabs._saveTask('${task.id}')" style="width: 100%; padding: ${isMobile ? '10px 12px' : '12px 14px'}; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: #FFFFFF; font-size: ${isMobile ? '1rem' : '1.2rem'}; height: ${isMobile ? '44px' : '48px'};" autocomplete="off">
        </div>
        
        <!-- DEADLINE -->
        <div>
          <div style="font-size: ${isMobile ? '0.85rem' : '1rem'}; font-weight: 700; color: #FFFFFF; margin-bottom: 4px; letter-spacing: 0.04em;">DEADLINE</div>
          <input type="date" id="task-duedate" value="${formatDateValue(task.dueDate)}" onchange="TaskTabs._saveTask('${task.id}')" style="width: 100%; padding: ${isMobile ? '10px 12px' : '12px 14px'}; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: #FFFFFF; font-size: ${isMobile ? '1rem' : '1.2rem'}; height: ${isMobile ? '44px' : '48px'};" autocomplete="off">
        </div>
        
        <!-- STATUS – MIT FARBE -->
        <div>
          <div style="font-size: ${isMobile ? '0.85rem' : '1rem'}; font-weight: 700; color: #FFFFFF; margin-bottom: 4px; letter-spacing: 0.04em;">STATUS</div>
          <select id="task-status-select" onchange="TaskTabs._saveTask('${task.id}'); var select = this; var color = select.options[select.selectedIndex].style.backgroundColor; select.style.backgroundColor = color; select.style.color = '#fff';" 
                  style="width: 100%; padding: ${isMobile ? '10px 12px' : '12px 14px'}; border-radius: 6px; border: 1px solid var(--border); background: ${currentStatusCfg.color}; color: #fff; height: ${isMobile ? '44px' : '48px'}; font-size: ${isMobile ? '1rem' : '1.1rem'}; font-weight: 600; appearance: auto; -webkit-appearance: auto;">
            ${statusOptions}
          </select>
        </div>
        
        <!-- PRIORITY – MIT FARBE -->
        <div>
          <div style="font-size: ${isMobile ? '0.85rem' : '1rem'}; font-weight: 700; color: #FFFFFF; margin-bottom: 4px; letter-spacing: 0.04em;">PRIORITY</div>
          <select id="task-priority-select" onchange="TaskTabs._saveTask('${task.id}'); var select = this; var color = select.options[select.selectedIndex].style.backgroundColor; select.style.backgroundColor = color; select.style.color = '#fff';" 
                  style="width: 100%; padding: ${isMobile ? '10px 12px' : '12px 14px'}; border-radius: 6px; border: 1px solid var(--border); background: ${currentPriorityCfg.color}; color: #fff; height: ${isMobile ? '44px' : '48px'}; font-size: ${isMobile ? '1rem' : '1.1rem'}; font-weight: 600; appearance: auto; -webkit-appearance: auto;">
            ${priorityOptions}
          </select>
        </div>
        
      </div>

      <!-- ═══ 3 SPALTEN ═══ -->
      <div style="display: grid; grid-template-columns: ${gridColumns}; gap: ${gridGap}; margin-bottom: 24px; align-items: start;">
        
        <!-- SPALTE 1: SUBTASKS -->
        <div style="background: var(--surface); border-radius: 8px; padding: ${isMobile ? '10px 12px' : '12px 14px'}; border: 1px solid var(--border);">
          <div style="font-size: ${isMobile ? '0.95rem' : '1rem'}; font-weight: 700; color: #FFFFFF; margin-bottom: 8px; border-bottom: 2px solid var(--border); padding-bottom: 6px;">
            SUBTASKS
          </div>
          <div style="display: flex; flex-direction: column; gap: 2px;">
            ${subtasksWithAddButton}
          </div>
        </div>

        <!-- SPALTE 2: PAYMENT & FINANCIALS -->
        <div style="background: var(--surface); border-radius: 8px; padding: ${isMobile ? '10px 12px' : '12px 14px'}; border: 1px solid var(--border);">
          <div style="font-size: ${isMobile ? '0.95rem' : '1rem'}; font-weight: 700; color: #FFFFFF; margin-bottom: 8px; border-bottom: 2px solid var(--border); padding-bottom: 6px;">
            PAYMENT & FINANCIALS
          </div>
          <div style="display: flex; flex-direction: column; gap: 2px;">
            ${financialsHtml}
          </div>
        </div>

        <!-- SPALTE 3: SHIPPING INFO -->
        <div style="background: var(--surface); border-radius: 8px; padding: ${isMobile ? '10px 12px' : '12px 14px'}; border: 1px solid var(--border);">
          <div style="font-size: ${isMobile ? '0.95rem' : '1rem'}; font-weight: 700; color: #FFFFFF; margin-bottom: 8px; border-bottom: 2px solid var(--border); padding-bottom: 6px;">
            SHIPPING INFO
          </div>
          <div style="display: flex; flex-direction: column; gap: 2px;">
            ${shippingHtml}
          </div>
        </div>
      </div>

      <!-- DOCUMENTS -->
      <div style="margin-top: 20px; border-top: 1px solid var(--border); padding-top: 16px;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          <span style="font-size: ${isMobile ? '0.95rem' : '1rem'}; font-weight: 700; color: #FFFFFF;">DOCUMENTS</span>
          <button onclick="TaskTabs._addAttachment('${task.id}')" style="background: none; border: 1px solid var(--border); border-radius: 4px; padding: ${isMobile ? '6px 14px' : '6px 16px'}; cursor: pointer; font-size: ${isMobile ? '0.85rem' : '0.9rem'}; color: #FFFFFF; transition: background 0.2s;" onmouseover="this.style.background='var(--surface2)'" onmouseout="this.style.background='transparent'">+ Add File</button>
        </div>
        <div style="display: flex; flex-direction: column; gap: 2px;">
          ${attachmentsHtml}
        </div>
        <input type="file" id="detail-attachment-input" style="display:none" multiple onchange="TaskTabs._handleAttachmentUpload('${task.id}', this)">
      </div>

      <!-- COMMENTS -->
      <div style="margin-top: 12px;">
        <div style="font-size: ${isMobile ? '0.95rem' : '1rem'}; font-weight: 700; color: #FFFFFF; margin-bottom: 6px;">COMMENTS</div>
        <textarea id="task-comments-text" rows="3" placeholder="Internal notes, comments..." onchange="TaskTabs._saveTask('${task.id}')" style="width: 100%; padding: ${isMobile ? '10px 14px' : '12px 16px'}; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: #FFFFFF; font-size: ${isMobile ? '0.9rem' : '0.95rem'}; resize: vertical; min-height: 60px;" autocomplete="off">${task.commentsText || ''}</textarea>
      </div>

      <!-- ═══ ACTIONS – MIT IDS FÜR EVENT-LISTENER ═══ -->
      <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border);">
        <button id="delete-task-btn-${task.id}" 
                style="background: none; border: 1px solid #EF4444; color: #EF4444; padding: ${isMobile ? '6px 14px' : '6px 16px'}; border-radius: 6px; cursor: pointer; font-size: ${isMobile ? '0.85rem' : '0.9rem'};">
          🗑 Delete
        </button>
        <div style="display: flex; gap: 8px;">
          <button onclick="TaskTabs.closeTab('${task.id}')" style="background: none; border: 1px solid var(--border); padding: ${isMobile ? '6px 14px' : '6px 16px'}; border-radius: 6px; cursor: pointer; color: #FFFFFF; font-size: ${isMobile ? '0.85rem' : '0.9rem'};">Close Tab</button>
          <button id="save-task-btn-${task.id}" 
                  style="background: #003366; color: white; border: none; padding: ${isMobile ? '6px 14px' : '6px 16px'}; border-radius: 6px; cursor: pointer; font-size: ${isMobile ? '0.85rem' : '0.9rem'};">
            💾 Save
          </button>
        </div>
      </div>

      <div style="display: flex; justify-content: space-between; margin-top: 12px; padding-top: 10px; font-size: 0.75rem; color: var(--text-3); border-top: 1px solid var(--border);">
        <span style="color: #FFFFFF;">Created: ${formatDisplayDate(task.createdAt)}</span>
        <span style="color: #FFFFFF;">Updated: ${formatDisplayDate(task.updatedAt)}</span>
      </div>
    `;
  },

  // ──────────────────────────────────────────────────────────
  // SAVE TASK
  // ──────────────────────────────────────────────────────────
  _saveTask(taskId) {
    console.log('💾 _saveTask AUFGERUFEN für Task:', taskId);
    
    let task = null;
    if (typeof AppState !== 'undefined' && AppState.tasks) {
      task = AppState.tasks.find(t => t.id === taskId);
    }
    if (!task && typeof Tasks !== 'undefined' && Tasks.getById) {
      task = Tasks.getById(taskId);
    }
    
    if (!task) {
      console.error('❌ Task nicht gefunden:', taskId);
      Components.toast('Task nicht gefunden', 'error');
      return;
    }

    const titleInput = document.getElementById('task-title-input');
    const descriptionInput = document.getElementById('task-description');
    const startDateInput = document.getElementById('task-startdate');
    const dueDateInput = document.getElementById('task-duedate');
    const statusSelect = document.getElementById('task-status-select');
    const prioritySelect = document.getElementById('task-priority-select');
    const commentsText = document.getElementById('task-comments-text');
    const shippingStatusSelect = document.getElementById('detail-shipping-status');
    const costInfoInput = document.getElementById('detail-cost-info');
    const bookingRefInput = document.getElementById('detail-booking-ref');
    const blNumberInput = document.getElementById('detail-bl-number');
    const etdInput = document.getElementById('detail-etd');
    const etaInput = document.getElementById('detail-eta');
    const sealNrInput = document.getElementById('detail-seal-nr');
    const containerNrInput = document.getElementById('detail-container-nr');
    const weightInput = document.getElementById('detail-weight');

    const financialData = {};
    const fields = ['downpayment', 'finalpayment', 'packaging', 'shippingCosts', 'trailCosts', 'warehouse'];
    fields.forEach(field => {
      const amountEl = document.getElementById(`financial-${field}-amount`);
      const currencyEl = document.getElementById(`financial-${field}-currency`);
      const invoiceEl = document.getElementById(`financial-${field}-invoice`);
      const dateEl = document.getElementById(`financial-${field}-date`);
      
      financialData[field] = {
        amount: this._parseAmount(amountEl?.value),
        currency: currencyEl?.value || 'EUR',
        date: dateEl?.value || null,
        invoiceNo: invoiceEl?.value || ''
      };
    });

    const subtaskItems = document.querySelectorAll('[style*="display: flex; align-items: center; gap: 10px; padding: 8px 4px;"]');
    const updatedSubtasks = [];
    subtaskItems.forEach(item => {
      const cb = item.querySelector('input[type="checkbox"]');
      const titleInputEl = item.querySelector('input[type="text"]');
      const dateInputEl = item.querySelector('input[type="date"]');
      const id = item.dataset?.subtaskId || generateId('st');
      if (titleInputEl && titleInputEl.value.trim()) {
        updatedSubtasks.push({
          id: id,
          title: titleInputEl.value.trim(),
          completed: cb ? cb.checked : false,
          completedDate: dateInputEl && dateInputEl.value ? dateInputEl.value : null
        });
      }
    });

    const updateData = {
      title: titleInput?.value || task.title,
      description: descriptionInput?.value || '',
      status: statusSelect?.value || task.status,
      priority: prioritySelect?.value || task.priority,
      projectId: task.projectId,
      startDate: startDateInput?.value || null,
      dueDate: dueDateInput?.value || null,
      commentsText: commentsText?.value || '',
      shippingStatus: shippingStatusSelect?.value || 'inquiry',
      costInfo: costInfoInput?.value || '',
      bookingRef: bookingRefInput?.value || '',
      blNumber: blNumberInput?.value || '',
      etd: etdInput?.value || null,
      eta: etaInput?.value || null,
      sealNr: sealNrInput?.value || '',
      containerNr: containerNrInput?.value || '',
      weight: weightInput?.value || '',
      financialData: financialData,
      subtasks: updatedSubtasks
    };

    console.log('📦 Update Data:', updateData);

    let saved = false;
    if (typeof AppState !== 'undefined' && AppState.tasks) {
      const index = AppState.tasks.findIndex(t => t.id === taskId);
      if (index !== -1) {
        AppState.tasks[index] = { ...AppState.tasks[index], ...updateData };
        saved = true;
        console.log('✅ Task in AppState.tasks aktualisiert');
      }
    }
    
    if (!saved && typeof Tasks !== 'undefined' && Tasks.update) {
      try {
        Tasks.update(taskId, updateData);
        saved = true;
        console.log('✅ Task via Tasks.update aktualisiert');
      } catch (e) {
        console.warn('Tasks.update fehlgeschlagen:', e);
      }
    }

    if (saved) {
      if (typeof DB !== 'undefined' && DB.saveAll) {
        DB.saveAll().catch(err => console.warn('DB save error:', err));
      }
      if (typeof App !== 'undefined' && App.scheduleSave) {
        App.scheduleSave();
      }
      if (typeof Tasks !== 'undefined' && Tasks._forceSave) {
        Tasks._forceSave();
      }

      const tab = this._tabs.find(t => t.id === taskId);
      if (tab) {
        tab.title = updateData.title || 'Unbenannt';
        tab.task = this._getTaskById(taskId);
        this._saveTabs();
      }

      Components.toast('✅ Task gespeichert', 'success');
      console.log('✅ Speichern abgeschlossen');
    } else {
      console.error('❌ Keine Methode gefunden, um Task zu speichern');
      Components.toast('❌ Fehler beim Speichern', 'error');
    }
  },

  // ──────────────────────────────────────────────────────────
  // DELETE TASK – FIXED
  // ──────────────────────────────────────────────────────────
  _deleteTask(taskId) {
    console.log('🗑️ _deleteTask AUFGERUFEN für Task:', taskId);
    
    // ─── Prüfen ob Task existiert ───
    const task = this._getTaskById(taskId);
    if (!task) {
      console.error('❌ Task nicht gefunden:', taskId);
      Components.toast('Task nicht gefunden', 'error');
      return;
    }

    // ─── Bestätigungsdialog ───
    const confirmDelete = confirm(`Möchten Sie den Task "${task.title}" wirklich löschen?`);
    
    if (!confirmDelete) {
      console.log('❌ Löschen abgebrochen');
      return;
    }

    console.log('🗑️ Lösche Task:', taskId, task.title);

    // ─── Task aus AppState.tasks entfernen ───
    let deleted = false;
    if (typeof AppState !== 'undefined' && AppState.tasks) {
      const index = AppState.tasks.findIndex(t => t.id === taskId);
      if (index !== -1) {
        AppState.tasks.splice(index, 1);
        deleted = true;
        console.log('✅ Task aus AppState.tasks entfernt');
      }
    }

    // ─── Task über Tasks.delete löschen (Fallback) ───
    if (!deleted && typeof Tasks !== 'undefined' && Tasks.delete) {
      try {
        Tasks.delete(taskId);
        deleted = true;
        console.log('✅ Task via Tasks.delete gelöscht');
      } catch (e) {
        console.warn('Tasks.delete fehlgeschlagen:', e);
      }
    }

    if (!deleted) {
      console.error('❌ Task konnte nicht gelöscht werden');
      Components.toast('❌ Fehler beim Löschen', 'error');
      return;
    }

    // ─── Speichern ───
    if (typeof DB !== 'undefined' && DB.saveAll) {
      DB.saveAll().catch(err => console.warn('DB save error:', err));
    }
    if (typeof App !== 'undefined' && App.scheduleSave) {
      App.scheduleSave();
    }
    if (typeof Tasks !== 'undefined' && Tasks._forceSave) {
      Tasks._forceSave();
    }

    // ─── Tab schließen ───
    this.closeTab(taskId);

    // ─── Toast ───
    Components.toast(`🗑️ Task "${task.title}" gelöscht`, 'info');
    console.log('✅ Löschen abgeschlossen');
  },

  // ──────────────────────────────────────────────────────────
  // HELFER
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

  _addSubtask(taskId) {
    const task = this._getTaskById(taskId);
    if (!task) return;
    if (!task.subtasks) task.subtasks = [];
    const newNumber = task.subtasks.length + 1;
    task.subtasks.push({
      id: generateId('st'),
      title: `${newNumber}. New Subtask`,
      completed: false,
      completedDate: null
    });
    this._updateTask(taskId, { subtasks: task.subtasks });
    this.render();
  },

  _deleteSubtask(taskId, subtaskId) {
    const task = this._getTaskById(taskId);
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
    this._updateTask(taskId, { subtasks: task.subtasks });
    this.render();
  },

  _updateSubtaskTitle(input) {
    const taskId = input.dataset.taskId;
    const subtaskId = input.dataset.subtaskId;
    const task = this._getTaskById(taskId);
    if (task && task.subtasks) {
      const subtask = task.subtasks.find(s => s.id === subtaskId);
      if (subtask) {
        subtask.title = input.value;
        this._updateTask(taskId, { subtasks: task.subtasks });
      }
    }
  },

  _updateSubtaskDate(input) {
    const taskId = input.dataset.taskId;
    const subtaskId = input.dataset.subtaskId;
    const task = this._getTaskById(taskId);
    if (task && task.subtasks) {
      const subtask = task.subtasks.find(s => s.id === subtaskId);
      if (subtask) {
        subtask.completedDate = input.value;
        if (input.value) {
          subtask.completed = true;
        } else {
          subtask.completed = false;
        }
        this._updateTask(taskId, { subtasks: task.subtasks });
      }
    }
  },

  _onSubtaskToggle(checkbox) {
    const taskId = checkbox.dataset.taskId;
    const subtaskId = checkbox.dataset.subtaskId;
    const task = this._getTaskById(taskId);
    if (task && task.subtasks) {
      const subtask = task.subtasks.find(s => s.id === subtaskId);
      if (subtask) {
        subtask.completed = checkbox.checked;
        if (checkbox.checked) {
          subtask.completedDate = new Date().toISOString().split('T')[0];
        } else {
          subtask.completedDate = null;
        }
        this._updateTask(taskId, { subtasks: task.subtasks });
      }
    }
  },

  _addAttachment(taskId) {
    const input = document.getElementById('detail-attachment-input');
    if (input) input.click();
  },

  async _handleAttachmentUpload(taskId, input) {
    const files = input.files;
    if (!files || files.length === 0) return;

    for (const file of files) {
      if (file.size > 10 * 1024 * 1024) {
        Components.toast(`File ${file.name} is too large (max 10MB)`, 'error');
        continue;
      }
      try {
        await Tasks.addAttachment(taskId, file);
        Components.toast(`✓ ${file.name} added`, 'success');
      } catch (err) {
        Components.toast(`Error with ${file.name}`, 'error');
      }
    }
    input.value = '';
    this.render();
  },

  async _removeAttachment(attachmentId, taskId) {
    if (confirm('Remove this file?')) {
      await Tasks.removeAttachment(attachmentId, taskId);
      this.render();
      Components.toast('File removed', 'info');
    }
  },

  _showTaskSelector() {
    const allTasks = typeof AppState !== 'undefined' && AppState.tasks ? AppState.tasks : [];
    const openTaskIds = this._tabs.map(t => t.id);
    const availableTasks = allTasks.filter(t => !openTaskIds.includes(t.id));

    if (availableTasks.length === 0) {
      Components.toast('Alle Tasks sind bereits geöffnet', 'info');
      return;
    }

    let selectHtml = availableTasks.map(t =>
      `<div onclick="TaskTabs.openTask('${t.id}'); Components.closeModal();"
            style="padding: 10px 14px; cursor: pointer; border-bottom: 1px solid var(--border); background: var(--surface); color: #FFFFFF; transition: background 0.2s; border-radius: 4px; font-size: 0.9rem;"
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

window.TaskTabs = TaskTabs;

document.addEventListener('DOMContentLoaded', function() {
  console.log('📋 DOM geladen, initialisiere TaskTabs...');
  setTimeout(() => {
    if (typeof TaskTabs !== 'undefined') {
      TaskTabs.init();
    }
  }, 500);
});

console.log('📋 TaskTabs geladen (DELETE FIXED mit Event-Listener)');