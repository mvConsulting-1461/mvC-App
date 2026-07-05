/* ui/render.js — main rendering orchestration */

const Render = {

  // ──────────────────────────────────────────────────────────
  // HELFER-FUNKTIONEN FÜR FINANCIALS-FORMATIERUNG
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
  // ROLLEN-CHECK
  // ──────────────────────────────────────────────────────────
  _isAdmin() {
    return AppState.currentUserRole === 'admin';
  },

  _isTeam() {
    return AppState.currentUserRole === 'team' || this._isAdmin();
  },

  _isKunde() {
    return AppState.currentUserRole === 'kunde';
  },

  // ──────────────────────────────────────────────────────────
  // BESTEHENDE FUNKTIONEN
  // ──────────────────────────────────────────────────────────

  refreshAll() {
    const financialsBtn = document.querySelector('.nav-item[data-view="financials"]');
    if (financialsBtn) {
      financialsBtn.style.display = this._isAdmin() ? 'flex' : 'none';
    }

    const adminBtn = document.querySelector('.nav-item[data-view="admin"]');
    if (adminBtn) {
      adminBtn.style.display = this._isAdmin() ? 'flex' : 'none';
    }

    this.refreshView();
    this.renderSidebar();
    this.renderFilterBar();
    this.updateViewTitle();
  },

  refreshView() {
    const view = AppState.ui.currentView;
    switch (view) {
      case 'kanban':      if (typeof KanbanView !== 'undefined') KanbanView.render(); break;
      case 'gantt':       if (typeof GanttView !== 'undefined') GanttView.render(); break;
      case 'calendar':    if (typeof CalendarView !== 'undefined') CalendarView.render(); break;
      case 'timeline':    if (typeof TimelineView !== 'undefined') TimelineView.render(); break;
      case 'eisenhower':  if (typeof EisenhowerView !== 'undefined') EisenhowerView.render(); break;
      case 'dashboard':   if (typeof DashboardView !== 'undefined') DashboardView.render(); break;
      case 'documents':   if (typeof DocumentsView !== 'undefined') DocumentsView.render(); break;
      case 'financials':  if (typeof FinancialsView !== 'undefined' && this._isAdmin()) FinancialsView.render(); break;
      case 'admin':       if (typeof AdminView !== 'undefined' && this._isAdmin()) AdminView.render(); break;
      default:            if (typeof KanbanView !== 'undefined') KanbanView.render();
    }
  },

  switchView(viewId) {
    if (AppState.ui.currentView === viewId) return;
    AppState.ui.currentView = viewId;
    if (typeof App !== 'undefined' && App.scheduleSave) App.scheduleSave();
    
    switch (viewId) {
      case 'kanban':      if (typeof KanbanView !== 'undefined') KanbanView.render(); break;
      case 'financials':  if (typeof FinancialsView !== 'undefined' && this._isAdmin()) FinancialsView.render(); break;
      case 'documents':   if (typeof DocumentsView !== 'undefined') DocumentsView.render(); break;
      case 'gantt':       if (typeof GanttView !== 'undefined') GanttView.render(); break;
      case 'calendar':    if (typeof CalendarView !== 'undefined') CalendarView.render(); break;
      case 'timeline':    if (typeof TimelineView !== 'undefined') TimelineView.render(); break;
      case 'eisenhower':  if (typeof EisenhowerView !== 'undefined') EisenhowerView.render(); break;
      case 'dashboard':   if (typeof DashboardView !== 'undefined') DashboardView.render(); break;
      case 'admin':       if (typeof AdminView !== 'undefined' && this._isAdmin()) AdminView.render(); break;
      default:            if (typeof KanbanView !== 'undefined') KanbanView.render();
    }
    
    this.updateViewTitle();
    
    document.querySelectorAll('.nav-item').forEach(btn => {
      if (btn.dataset.view === viewId) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  },

  renderSidebar() {
    const projectsContainer = document.getElementById('sidebar-projects');
    if (projectsContainer) {
      const projects = AppState.projects || [];
      if (projects.length === 0) {
        projectsContainer.innerHTML = `<div class="sidebar-empty">No projects</div>`;
      } else {
        projectsContainer.innerHTML = projects.map(p => {
          return `
            <div class="sidebar-project-item" data-project-id="${p.id}" style="display: flex; align-items: center; justify-content: space-between; padding: 6px 8px; border-radius: 6px; margin-bottom: 2px; transition: background 0.2s;">
              <div style="display: flex; align-items: center; gap: 8px; flex: 1; cursor: pointer;" onclick="App.setCurrentProject('${p.id}')">
                <span class="sidebar-project-dot" style="background:${p.color || '#4A90E2'}; width: 10px; height: 10px; border-radius: 50%;"></span>
                <span class="sidebar-project-name" style="font-size: 0.85rem;">${Helpers.escapeHtml(p.name)}</span>
              </div>
              ${this._isAdmin() ? `
              <div class="project-actions" style="display: none; gap: 4px;">
                <button class="icon-btn edit-project-btn" data-project-id="${p.id}" style="width: 22px; height: 22px; font-size: 0.7rem;" title="Projekt bearbeiten">✏️</button>
                <button class="icon-btn delete-project-btn" data-project-id="${p.id}" style="width: 22px; height: 22px; font-size: 0.7rem;" title="Projekt löschen">✕</button>
              </div>
              ` : ''}
            </div>
          `;
        }).join('');

        if (this._isAdmin()) {
          document.querySelectorAll('.sidebar-project-item').forEach(item => {
            item.addEventListener('mouseenter', () => {
              const actions = item.querySelector('.project-actions');
              if (actions) actions.style.display = 'flex';
            });
            item.addEventListener('mouseleave', () => {
              const actions = item.querySelector('.project-actions');
              if (actions) actions.style.display = 'none';
            });
          });

          document.querySelectorAll('.edit-project-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
              e.stopPropagation();
              const projectId = btn.dataset.projectId;
              const project = AppState.projects.find(p => p.id === projectId);
              if (project && typeof Components !== 'undefined' && Components.projectForm) {
                Components.projectForm(project);
              }
            });
          });

          document.querySelectorAll('.delete-project-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
              e.stopPropagation();
              const projectId = btn.dataset.projectId;
              const project = AppState.projects.find(p => p.id === projectId);
              if (!project) return;
              const taskCount = AppState.tasks.filter(t => t.projectId === projectId).length;
              if (confirm(`Projekt "${project.name}" und alle ${taskCount} zugehörigen Tasks wirklich löschen?`)) {
                AppState.tasks = AppState.tasks.filter(t => t.projectId !== projectId);
                AppState.projects = AppState.projects.filter(p => p.id !== projectId);
                if (typeof Tasks !== 'undefined' && Tasks._forceSave) Tasks._forceSave();
                Render.refreshAll();
                Components.toast(`Projekt "${project.name}" gelöscht`, 'info');
              }
            });
          });
        }
      }
    }

    const teamContainer = document.getElementById('sidebar-team');
    if (teamContainer) {
      const users = AppState.users || [];
      if (users.length === 0) {
        teamContainer.innerHTML = `<div class="sidebar-empty">No members</div>`;
      } else {
        teamContainer.innerHTML = users.map(u => `
          <div class="sidebar-member-item" style="display: flex; align-items: center; gap: 8px; padding: 6px 8px;">
            <div class="avatar avatar-sm" style="background:${u.color || '#888'}">${Format.initials(u.name)}</div>
            <span class="sidebar-member-name">${Helpers.escapeHtml(u.name)}</span>
          </div>
        `).join('');
      }
    }

    // Admin-Button dynamisch einfügen
    const navContainer = document.querySelector('.sidebar-nav');
    if (navContainer) {
      const existingAdminBtn = navContainer.querySelector('.nav-item[data-view="admin"]');
      if (existingAdminBtn) existingAdminBtn.remove();

      if (this._isAdmin()) {
        const adminBtn = document.createElement('button');
        adminBtn.className = 'nav-item';
        adminBtn.dataset.view = 'admin';
        adminBtn.innerHTML = `<span class="nav-icon">👑</span><span class="nav-text">Admin</span>`;
        adminBtn.addEventListener('click', () => {
          if (typeof Render !== 'undefined') Render.switchView('admin');
        });
        navContainer.appendChild(adminBtn);
      }
    }

    const profile = (AppState.settings && AppState.settings.profile) || {};
    const nameEl = document.getElementById('sb-profile-name');
    const desgEl = document.getElementById('sb-profile-desg');
    const avatarEl = document.getElementById('sb-profile-avatar');
    if (nameEl) nameEl.textContent = profile.name || 'Set your profile';
    if (desgEl) desgEl.textContent = profile.designation || 'Click Settings to configure';
    if (avatarEl) {
      if (profile.avatar) {
        avatarEl.innerHTML = `<img src="${profile.avatar}" class="avatar-img-fill">`;
      } else {
        avatarEl.textContent = profile.name ? Format.initials(profile.name) : '?';
        avatarEl.style.background = '#4A90E2';
      }
    }
  },

  renderFilterBar() {
    const projectFilter = document.getElementById('filter-project');
    if (projectFilter) {
      const currentValue = projectFilter.value;
      const projects = AppState.projects || [];
      
      let options = '<option value="">All Projects</option>';
      projects.forEach(project => {
        const selected = (currentValue === project.id) ? 'selected' : '';
        options += `<option value="${project.id}" ${selected}>${Helpers.escapeHtml(project.name)}</option>`;
      });
      
      projectFilter.innerHTML = options;
      
      if (!projectFilter._hasListener) {
        projectFilter.addEventListener('change', (e) => {
          const projectId = e.target.value || null;
          if (typeof Filters !== 'undefined') {
            Filters.set('projectId', projectId);
          }
          Render.refreshView();
        });
        projectFilter._hasListener = true;
      }
    }
    
    const statusFilter = document.getElementById('filter-status');
    if (statusFilter && !statusFilter._hasListener) {
      statusFilter.addEventListener('change', (e) => {
        const status = e.target.value || null;
        if (typeof Filters !== 'undefined') Filters.set('status', status);
        Render.refreshView();
      });
      statusFilter._hasListener = true;
    }
    
    const priorityFilter = document.getElementById('filter-priority');
    if (priorityFilter && !priorityFilter._hasListener) {
      priorityFilter.addEventListener('change', (e) => {
        const priority = e.target.value || null;
        if (typeof Filters !== 'undefined') Filters.set('priority', priority);
        Render.refreshView();
      });
      priorityFilter._hasListener = true;
    }
    
    const assigneeFilter = document.getElementById('filter-assignee');
    if (assigneeFilter) {
      const currentValue = assigneeFilter.value;
      const users = AppState.users || [];
      
      let options = '<option value="">All Members</option>';
      users.forEach(user => {
        const selected = (currentValue === user.id) ? 'selected' : '';
        options += `<option value="${user.id}" ${selected}>${Helpers.escapeHtml(user.name)}</option>`;
      });
      
      assigneeFilter.innerHTML = options;
      
      if (!assigneeFilter._hasListener) {
        assigneeFilter.addEventListener('change', (e) => {
          const userId = e.target.value || null;
          if (typeof Filters !== 'undefined') Filters.set('assignedTo', userId);
          Render.refreshView(); 
        });
        assigneeFilter._hasListener = true;
      }
    }
    
    const clearFiltersBtn = document.getElementById('clear-filters-btn');
    if (clearFiltersBtn && !clearFiltersBtn._hasListener) {
      clearFiltersBtn.addEventListener('click', () => {
        if (projectFilter) projectFilter.value = '';
        if (statusFilter) statusFilter.value = '';
        if (priorityFilter) priorityFilter.value = '';
        if (assigneeFilter) assigneeFilter.value = '';
        if (typeof Filters !== 'undefined') Filters.reset();
        
        const searchInput = document.getElementById('search-input');
        if (searchInput) {
          searchInput.value = '';
          const searchClear = document.getElementById('search-clear');
          if (searchClear) searchClear.classList.add('hidden');
          if (typeof Filters !== 'undefined') Filters.setSearch('');
        }
        Render.refreshView();
        if (typeof Components !== 'undefined') Components.toast('All filters cleared', 'info');
      });
      clearFiltersBtn._hasListener = true;
    }
  },

  updateViewTitle() {
    const title = document.getElementById('view-title');
    if (title && AppState.ui && AppState.ui.currentView) {
      const viewNames = {
        'kanban': 'Projects',
        'financials': 'Financials',
        'documents': 'Documents',
        'gantt': 'Gantt Chart',
        'calendar': 'Calendar',
        'timeline': 'Timeline',
        'eisenhower': 'Priority Matrix',
        'dashboard': 'Dashboard',
        'admin': 'Admin Panel'
      };
      title.textContent = viewNames[AppState.ui.currentView] || 'ProjectFlow';
    }
  },

  _getUnavailablePreview(attachment, taskId) {
    return `
      <div style="text-align: center; padding: 40px;">
        <span style="font-size: 3rem;">📎</span>
        <p style="margin: 16px 0; color: var(--text-3);">Für diesen Dateityp ist keine direkte Vorschau verfügbar.</p>
        <button class="btn btn-primary" onclick="Tasks.downloadAttachment('${attachment.id}', '${taskId}');Components.closeModal()">📥 Herunterladen</button>
      </div>
    `;
  },

  openPreview(attachmentId, taskId) {
    const task = Tasks.getById(taskId);
    if (!task || !task.attachments) return;
    
    const attachment = task.attachments.find(a => a.id === attachmentId);
    if (!attachment) return;
    
    let previewContent = '';
    const fileExt = attachment.name.split('.').pop().toLowerCase();
    
    if (attachment.type && attachment.type.startsWith('image/')) {
      previewContent = `
        <div style="text-align: center; padding: 20px;">
          <img src="${attachment.data}" style="max-width: 100%; max-height: 70vh; border-radius: 8px;" alt="${Helpers.escapeHtml(attachment.name)}">
        </div>
      `;
    } else if (fileExt === 'pdf') {
      previewContent = `
        <div style="height: 70vh;">
          <iframe src="${attachment.data}#toolbar=1" style="width: 100%; height: 100%; border: none; border-radius: 8px;"></iframe>
        </div>
      `;
    } else if (fileExt === 'txt' || fileExt === 'csv' || fileExt === 'md' || fileExt === 'json') {
      try {
        const base64Data = attachment.data.split(',')[1];
        const textContent = atob(base64Data);
        previewContent = `
          <div style="background: #1e1e1e; padding: 16px; border-radius: 8px; max-height: 70vh; overflow: auto;">
            <pre style="white-space: pre-wrap; font-family: monospace; margin: 0; color: #e0e0e0; font-size: 0.8rem;">${Helpers.escapeHtml(textContent)}</pre>
          </div>
        `;
      } catch(e) {
        previewContent = this._getUnavailablePreview(attachment, taskId);
      }
    } else {
      previewContent = this._getUnavailablePreview(attachment, taskId);
    }
    
    const modalBody = `
      <div style="min-width: 500px; max-width: 90vw; max-height: 85vh; overflow: hidden;">
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--border);">
          <h3 style="margin: 0; font-size: 1rem;">📄 ${Helpers.escapeHtml(attachment.name)}</h3>
          <button class="icon-btn" onclick="Components.closeModal()" style="font-size: 1.2rem;">✕</button>
        </div>
        <div class="preview-body" style="overflow: auto; max-height: 65vh;">
          ${previewContent}
        </div>
        <div style="display: flex; justify-content: flex-end; margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--border);">
          <button class="btn btn-primary" onclick="Tasks.downloadAttachment('${attachment.id}', '${taskId}'); Components.closeModal();" style="padding: 6px 16px;">📥 Herunterladen</button>
        </div>
      </div>
    `;
    
    if (typeof Components !== 'undefined' && Components.modal) {
      Components.modal(`Vorschau: ${Helpers.escapeHtml(attachment.name)}`, modalBody);
    }
  },

  _modalHasChanges: false,
  _currentModalTaskId: null,

  _markModalChanged() {
    this._modalHasChanges = true;
  },

  _resetModalChanges() {
    this._modalHasChanges = false;
  },

  _confirmClose(callback) {
    if (this._modalHasChanges) {
      if (typeof Components !== 'undefined' && Components.confirm) {
        Components.confirm('Es gibt ungespeicherte Änderungen. Möchten Sie speichern?', 
          () => { if (callback && callback.save) callback.save(); },
          () => { if (callback && callback.cancel) callback.cancel(); }
        );
      } else {
        if (confirm('Es gibt ungespeicherte Änderungen. Möchten Sie speichern?')) {
          if (callback && callback.save) callback.save();
        } else if (callback && callback.cancel) callback.cancel();
      }
    } else if (callback && callback.cancel) {
      callback.cancel();
    }
  },

  openDetailPanel(taskId) {
    const task = Tasks.getById(taskId);
    if (!task) {
      Components.toast('Aufgabe nicht gefunden', 'error');
      return;
    }

    if (!this._isTeam()) {
      Components.toast('❌ Keine Berechtigung für diese Aktion', 'error');
      return;
    }

    this._currentModalTaskId = taskId;
    this._resetModalChanges();

    if (!task.destination) task.destination = '';
    if (!task.eta) task.eta = '';
    if (!task.etd) task.etd = '';
    if (!task.blNumber) task.blNumber = '';
    if (!task.commentsText) task.commentsText = '';
    if (!task.financialData) task.financialData = {
      downpayment: { amount: '', date: '', currency: 'EUR', invoiceNo: '' },
      finalpayment: { amount: '', date: '', currency: 'EUR', invoiceNo: '' },
      packaging: { amount: '', date: '', currency: 'EUR', invoiceNo: '' },
      shippingCosts: { amount: '', date: '', currency: 'EUR', invoiceNo: '' },
      trailCosts: { amount: '', date: '', currency: 'EUR', invoiceNo: '' },
      warehouse: { amount: '', date: '', currency: 'EUR', invoiceNo: '' }
    };
    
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

    const defaultSubtasks = [
		'Offer to Customer', 'Invoice to Customer', 'Order + Payment Coal',
		'Order + Payment Packaging', 'Start Production + QC Reports',
		'Container Booking', 'Container Loading', 'Shipping Documents to Customer',
		'Follow-up', 'Arrival at Customer'
    ];
    
    const subtasks = task.subtasks && task.subtasks.length ? task.subtasks : 
      defaultSubtasks.map((title, idx) => ({ id: generateId('st'), title, completed: false, completedDate: null }));

    const subtasksHtml = subtasks.map((st, idx) => `
      <div class="subtask-row" data-subtask-id="${st.id}" style="display: flex; align-items: center; gap: 8px; padding: 8px 0; border-bottom: 1px solid var(--border);">
        <input type="checkbox" class="detail-subtask-cb" data-task-id="${task.id}" data-subtask-id="${st.id}" ${st.completed ? 'checked' : ''} onchange="Render._toggleDetailSubtask(this); Render._markModalChanged()" style="width: 18px; height: 18px; cursor: pointer;">
        <input type="text" class="subtask-title-input" value="${Helpers.escapeHtml(st.title)}" data-task-id="${task.id}" data-subtask-id="${st.id}" onchange="Render._updateSubtaskTitle(this); Render._markModalChanged()" style="flex: 1; font-size: 0.85rem; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text);" autocomplete="off">
        <input type="date" class="detail-subtask-date" value="${st.completedDate || ''}" data-task-id="${task.id}" data-subtask-id="${st.id}" onblur="Render._updateSubtaskDate(this); Render._markModalChanged()" style="padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.85rem; width: 120px;" autocomplete="off">
        <button class="icon-btn danger-hover" onclick="Render._deleteSubtask('${task.id}', '${st.id}'); Render._markModalChanged()" style="width: 28px; height: 28px; font-size: 0.85rem;" title="Löschen">✕</button>
      </div>
    `).join('');

    let attachmentsHtml = '<div style="text-align: center; padding: 20px; color: var(--text-3); font-size: 0.85rem;">📎 Keine Dateianhänge</div>';
    if (task.attachments && task.attachments.length) {
      attachmentsHtml = task.attachments.map(att => {
        const fileExt = att.name.split('.').pop().toLowerCase();
        const isPreviewable = (att.type && att.type.startsWith('image/')) || fileExt === 'pdf' || fileExt === 'txt' || fileExt === 'csv' || fileExt === 'md' || fileExt === 'json';
        const description = att.description || '';
        return `
          <div style="background: var(--surface); border-radius: 8px; margin-bottom: 8px; border: 1px solid var(--border); padding: 8px 12px;">
            <div style="display: flex; align-items: center; gap: 16px; flex-wrap: nowrap;">
              <div style="display: flex; align-items: center; gap: 8px; flex: 1; min-width: 0;">
                <span style="font-size: 0.9rem; flex-shrink: 0;">📄</span>
                <span style="font-size: 0.8rem; font-weight: 500; color: var(--text); overflow: hidden; text-overflow: ellipsis; white-space: nowrap;" title="${Helpers.escapeHtml(att.name)}">${Helpers.escapeHtml(att.name)}</span>
              </div>
              <div style="width: 260px; flex-shrink: 0;">
                <input type="text" class="attachment-description-input" data-attachment-id="${att.id}" data-task-id="${task.id}" value="${Helpers.escapeHtml(description)}" placeholder="Beschreibung (z. B. Rechnung...)" style="width: 100%; padding: 6px 8px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem;" onchange="Render._updateAttachmentDescription(this)" autocomplete="off">
              </div>
              <div style="display: flex; align-items: center; gap: 8px; flex-shrink: 0;">
                <span style="font-size: 0.65rem; color: var(--text-3); white-space: nowrap; width: 55px; text-align: right;">${(att.size / 1024).toFixed(0)} KB</span>
                <div style="display: flex; gap: 4px;">
                  ${isPreviewable ? `<button class="icon-btn" onclick="Render.openPreview('${att.id}', '${task.id}')" style="width: 26px; height: 26px; font-size: 0.75rem;" title="Vorschau">👁️</button>` : ''}
                  <button class="icon-btn" onclick="Tasks.downloadAttachment('${att.id}', '${task.id}')" style="width: 26px; height: 26px; font-size: 0.75rem;" title="Download">⬇️</button>
                  <button class="icon-btn danger-hover" onclick="Render._removeAttachment('${att.id}', '${task.id}'); Render._markModalChanged()" style="width: 26px; height: 26px; font-size: 0.75rem;" title="Löschen">✕</button>
                </div>
              </div>
            </div>
          </div>
        `;
      }).join('');
    }

    const statusOptions = Object.entries(CONFIG.STATUSES);
    const currentStatusCfg = CONFIG.STATUSES[task.status] || CONFIG.STATUSES.todo;
    
    const statusDropdownHtml = `
      <div class="status-dropdown-container" style="position: relative; display: inline-block;">
        <div class="status-dropdown-trigger" data-task-id="${task.id}" style="background: ${currentStatusCfg.color}; color: white; padding: 8px 16px; border-radius: 30px; font-size: 0.8rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
          ${currentStatusCfg.label}
          <span style="font-size: 0.7rem;">▼</span>
        </div>
        <div class="status-dropdown-menu" style="position: absolute; top: 100%; right: 0; background: var(--surface); border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); min-width: 140px; z-index: 1000; display: none; overflow: hidden; margin-top: 4px; border: 1px solid var(--border);">
          ${statusOptions.map(([key, cfg]) => `
            <div class="status-dropdown-item" data-status="${key}" data-task-id="${task.id}" style="padding: 10px 16px; cursor: pointer; transition: background 0.2s; background: var(--surface); color: ${cfg.color}; border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 8px;">
              <span style="width: 10px; height: 10px; border-radius: 50%; background: ${cfg.color}; display: inline-block;"></span>
              ${cfg.label}
            </div>
          `).join('')}
        </div>
      </div>
    `;

    const priorityOptions = Object.entries(CONFIG.PRIORITIES);
    const currentPriorityCfg = CONFIG.PRIORITIES[task.priority] || CONFIG.PRIORITIES.medium;
    
    const priorityDropdownHtml = `
      <div class="priority-dropdown-container" style="position: relative; display: inline-block;">
        <div class="priority-dropdown-trigger" data-task-id="${task.id}" style="background: ${currentPriorityCfg.color}; color: white; padding: 8px 16px; border-radius: 30px; font-size: 0.8rem; font-weight: 700; cursor: pointer; display: inline-flex; align-items: center; gap: 8px;">
          ${currentPriorityCfg.label}
          <span style="font-size: 0.7rem;">▼</span>
        </div>
        <div class="priority-dropdown-menu" style="position: absolute; top: 100%; right: 0; background: var(--surface); border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); min-width: 140px; z-index: 1000; display: none; overflow: hidden; margin-top: 4px; border: 1px solid var(--border);">
          ${priorityOptions.map(([key, cfg]) => `
            <div class="priority-dropdown-item" data-priority="${key}" data-task-id="${task.id}" style="padding: 10px 16px; cursor: pointer; transition: background 0.2s; background: var(--surface); color: ${cfg.color}; border-bottom: 1px solid var(--border); display: flex; align-items: center; gap: 8px;">
              <span style="width: 10px; height: 10px; border-radius: 50%; background: ${cfg.color}; display: inline-block;"></span>
              ${cfg.label}
            </div>
          `).join('')}
        </div>
      </div>
    `;

    const currencyOptions = (currentCurrency) => {
      const currencies = [
        { code: 'EUR', symbol: '€' },
        { code: 'USD', symbol: '$' },
        { code: 'IDR', symbol: 'Rp' }
      ];
      return currencies.map(c => `
        <option value="${c.code}" ${currentCurrency === c.code ? 'selected' : ''}>${c.code}</option>
      `).join('');
    };

    const isAdmin = this._isAdmin();

    // ════════════════════════════════════════════════════════════
    // NEU: SUBTASKS | PAYMENT & FINANCIALS | SHIPPING INFO
    // ════════════════════════════════════════════════════════════
    const modalBody = `
      <div style="max-width: 1600px; width: 98%; margin: 0 auto; padding: 4px 12px 16px 12px;">
        
        <div style="display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 20px; align-items: end;">
          <div style="flex: 2; min-width: 180px;">
            <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-3); margin-bottom: 6px;">PROJECT NO.</div>
            <input type="text" id="detail-task-title" value="${Helpers.escapeHtml(task.title)}" onchange="Render._markModalChanged()" style="width: 100%; padding: 14px 16px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 1.3rem; font-weight: 700; height: 56px;" autocomplete="off">
          </div>
          <div style="flex: 0.7; min-width: 100px;">
            <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-3); margin-bottom: 6px;">START</div>
            <input type="date" id="detail-start-date" value="${formatDateValue(task.startDate)}" onchange="Render._markModalChanged()" style="width: 100%; padding: 14px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 1.3rem; font-weight: 500; height: 56px;" autocomplete="off">
          </div>
          <div style="flex: 0.7; min-width: 100px;">
            <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-3); margin-bottom: 6px;">DEADLINE</div>
            <input type="date" id="detail-due-date" value="${formatDateValue(task.dueDate)}" onchange="Render._markModalChanged()" style="width: 100%; padding: 14px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 1.3rem; font-weight: 500; height: 56px;" autocomplete="off">
          </div>
          <div style="display: flex; flex-wrap: wrap; gap: 12px; align-items: end; flex: 2;">
            <div style="flex: 1; min-width: 120px;">
              <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-3); margin-bottom: 6px;">DESTINATION</div>
              <input type="text" id="detail-destination" value="${Helpers.escapeHtml(task.destination || '')}" onchange="Render._markModalChanged()" placeholder="Destination" style="width: 100%; padding: 14px 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 1.3rem; font-weight: 500; height: 56px;" autocomplete="off">
            </div>
            <div style="display: flex; gap: 8px; align-items: end;">
              ${statusDropdownHtml}
              ${priorityDropdownHtml}
            </div>
          </div>
        </div>

        <div style="display: flex; gap: 16px; margin-bottom: 20px;">
          <div style="width: 150px;">
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-3); margin-bottom: 4px;">PORTFOLIO</div>
            <select id="detail-project-select" onchange="Render._markModalChanged()" style="width: 100%; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 0.85rem;" autocomplete="off">
              ${AppState.projects.map(p => `<option value="${p.id}" ${task.projectId === p.id ? 'selected' : ''}>${Helpers.escapeHtml(p.name)}</option>`).join('')}
            </select>
          </div>
          <div style="flex: 1;">
            <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-3); margin-bottom: 4px;">ORDER DETAILS</div>
            <textarea id="detail-description" rows="2" onchange="Render._markModalChanged()" style="width: 100%; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); resize: vertical; font-size: 0.85rem;" autocomplete="off">${task.description ? Helpers.escapeHtml(task.description) : ''}</textarea>
          </div>
        </div>

        <!-- ⭐ 3-SPALTEN: SUBTASKS | PAYMENT & FINANCIALS | SHIPPING INFO ⭐ -->
        <div style="display: flex; gap: 16px; margin-bottom: 20px; align-items: stretch; flex-wrap: wrap;">
          
          <!-- SPALTE 1: SUBTASKS -->
          <div style="flex: 1; min-width: 280px; background: var(--surface2); border-radius: 8px; padding: 12px; border: 1px solid var(--border);">
            <div style="display: flex; justify-content: space-between; align-items: center; min-height: 32px; margin-bottom: 10px;">
              <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-3);">SUBTASKS</div>
              <button class="btn btn-ghost" onclick="Render._addSubtaskModal('${task.id}'); Render._markModalChanged()" style="padding: 3px 10px; font-size: 0.7rem; border-radius: 5px; cursor: pointer;">+ Add</button>
            </div>
            <div style="border-radius: 6px;">
              ${subtasksHtml}
            </div>
          </div>

          <!-- SPALTE 2: PAYMENT & FINANCIALS -->
          <div style="flex: 1; min-width: 340px; background: var(--surface2); border-radius: 8px; padding: 12px; border: 1px solid var(--border);">
            <div style="min-height: 32px; margin-bottom: 10px;">
              <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-3);">PAYMENT & FINANCIALS</div>
            </div>
            <div>
              ${isAdmin ? `
              <!-- Downpayment -->
              <div style="margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid var(--border);">
                <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">Downpayment</div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                  <input type="text" id="financial-downpayment-amount" value="${this._formatAmountForDisplay(task.financialData?.downpayment?.amount)}" onchange="Render._markModalChanged()" placeholder="Betrag" style="flex: 1.5; min-width: 80px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                  <select id="financial-downpayment-currency" onchange="Render._markModalChanged()" style="width: 70px; padding: 8px 4px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem;" autocomplete="off">
                    ${currencyOptions(task.financialData?.downpayment?.currency || 'EUR')}
                  </select>
                  <input type="text" id="financial-downpayment-invoice" value="${Helpers.escapeHtml(task.financialData?.downpayment?.invoiceNo || '')}" onchange="Render._markModalChanged()" placeholder="Invoice No." style="flex: 1.5; min-width: 100px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                  <input type="date" id="financial-downpayment-date" value="${formatDateValue(task.financialData?.downpayment?.date)}" onchange="Render._markModalChanged()" style="flex: 1; min-width: 110px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                </div>
              </div>
              <!-- Finalpayment -->
              <div style="margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid var(--border);">
                <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">Finalpayment</div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                  <input type="text" id="financial-finalpayment-amount" value="${this._formatAmountForDisplay(task.financialData?.finalpayment?.amount)}" onchange="Render._markModalChanged()" placeholder="Betrag" style="flex: 1.5; min-width: 80px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                  <select id="financial-finalpayment-currency" onchange="Render._markModalChanged()" style="width: 70px; padding: 8px 4px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem;" autocomplete="off">
                    ${currencyOptions(task.financialData?.finalpayment?.currency || 'EUR')}
                  </select>
                  <input type="text" id="financial-finalpayment-invoice" value="${Helpers.escapeHtml(task.financialData?.finalpayment?.invoiceNo || '')}" onchange="Render._markModalChanged()" placeholder="Invoice No." style="flex: 1.5; min-width: 100px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                  <input type="date" id="financial-finalpayment-date" value="${formatDateValue(task.financialData?.finalpayment?.date)}" onchange="Render._markModalChanged()" style="flex: 1; min-width: 110px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                </div>
              </div>
              <!-- Packaging -->
              <div style="margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid var(--border);">
                <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">Packaging</div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                  <input type="text" id="financial-packaging-amount" value="${this._formatAmountForDisplay(task.financialData?.packaging?.amount)}" onchange="Render._markModalChanged()" placeholder="Betrag" style="flex: 1.5; min-width: 80px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                  <select id="financial-packaging-currency" onchange="Render._markModalChanged()" style="width: 70px; padding: 8px 4px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem;" autocomplete="off">
                    ${currencyOptions(task.financialData?.packaging?.currency || 'EUR')}
                  </select>
                  <input type="text" id="financial-packaging-invoice" value="${Helpers.escapeHtml(task.financialData?.packaging?.invoiceNo || '')}" onchange="Render._markModalChanged()" placeholder="Invoice No." style="flex: 1.5; min-width: 100px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                  <input type="date" id="financial-packaging-date" value="${formatDateValue(task.financialData?.packaging?.date)}" onchange="Render._markModalChanged()" style="flex: 1; min-width: 110px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                </div>
              </div>
              <!-- Shipping Costs -->
              <div style="margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid var(--border);">
                <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">Shipping Costs</div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                  <input type="text" id="financial-shipping-amount" value="${this._formatAmountForDisplay(task.financialData?.shippingCosts?.amount)}" onchange="Render._markModalChanged()" placeholder="Betrag" style="flex: 1.5; min-width: 80px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                  <select id="financial-shipping-currency" onchange="Render._markModalChanged()" style="width: 70px; padding: 8px 4px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem;" autocomplete="off">
                    ${currencyOptions(task.financialData?.shippingCosts?.currency || 'EUR')}
                  </select>
                  <input type="text" id="financial-shipping-invoice" value="${Helpers.escapeHtml(task.financialData?.shippingCosts?.invoiceNo || '')}" onchange="Render._markModalChanged()" placeholder="Invoice No." style="flex: 1.5; min-width: 100px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                  <input type="date" id="financial-shipping-date" value="${formatDateValue(task.financialData?.shippingCosts?.date)}" onchange="Render._markModalChanged()" style="flex: 1; min-width: 110px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                </div>
              </div>
              <!-- Trail Costs -->
              <div style="margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid var(--border);">
                <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">Trail Costs</div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                  <input type="text" id="financial-trail-amount" value="${this._formatAmountForDisplay(task.financialData?.trailCosts?.amount)}" onchange="Render._markModalChanged()" placeholder="Betrag" style="flex: 1.5; min-width: 80px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                  <select id="financial-trail-currency" onchange="Render._markModalChanged()" style="width: 70px; padding: 8px 4px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem;" autocomplete="off">
                    ${currencyOptions(task.financialData?.trailCosts?.currency || 'EUR')}
                  </select>
                  <input type="text" id="financial-trail-invoice" value="${Helpers.escapeHtml(task.financialData?.trailCosts?.invoiceNo || '')}" onchange="Render._markModalChanged()" placeholder="Invoice No." style="flex: 1.5; min-width: 100px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                  <input type="date" id="financial-trail-date" value="${formatDateValue(task.financialData?.trailCosts?.date)}" onchange="Render._markModalChanged()" style="flex: 1; min-width: 110px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                </div>
              </div>
              <!-- Warehouse -->
              <div style="margin-bottom: 12px; padding-bottom: 10px; border-bottom: 1px solid var(--border);">
                <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">Warehouse</div>
                <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                  <input type="text" id="financial-warehouse-amount" value="${this._formatAmountForDisplay(task.financialData?.warehouse?.amount)}" onchange="Render._markModalChanged()" placeholder="Betrag" style="flex: 1.5; min-width: 80px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                  <select id="financial-warehouse-currency" onchange="Render._markModalChanged()" style="width: 70px; padding: 8px 4px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem;" autocomplete="off">
                    ${currencyOptions(task.financialData?.warehouse?.currency || 'EUR')}
                  </select>
                  <input type="text" id="financial-warehouse-invoice" value="${Helpers.escapeHtml(task.financialData?.warehouse?.invoiceNo || '')}" onchange="Render._markModalChanged()" placeholder="Invoice No." style="flex: 1.5; min-width: 100px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                  <input type="date" id="financial-warehouse-date" value="${formatDateValue(task.financialData?.warehouse?.date)}" onchange="Render._markModalChanged()" style="flex: 1; min-width: 110px; padding: 8px 6px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); font-size: 0.8rem;" autocomplete="off">
                </div>
              </div>
              ` : '<div style="color: var(--text-3); font-size: 0.8rem; text-align: center; padding: 20px;">Nur für Admins sichtbar</div>'}
            </div>
          </div>

          <!-- SPALTE 3: SHIPPING INFO (NEUE REIHENFOLGE) -->
<div style="flex: 0.4; min-width: 180px; background: var(--surface2); border-radius: 8px; padding: 12px; border: 1px solid var(--border);">
    <div style="min-height: 32px; margin-bottom: 10px;">
        <div style="font-size: 0.75rem; font-weight: 700; color: var(--text-3);">SHIPPING INFO</div>
    </div>
    <div style="display: flex; flex-direction: column; gap: 6px;">
        
        <!-- 1. Status (mit FARB-Hinterlegung - dauerhaft) -->
        <div>
            <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">Status</div>
            <select id="detail-shipping-status" 
                    onchange="Render._markModalChanged(); var select = this; var color = select.options[select.selectedIndex].getAttribute('data-color'); select.style.backgroundColor = color; select.style.color = '#fff';" 
                    style="width: 100%; padding: 4px 6px; border-radius: 4px; border: 1px solid var(--border); background: ${task.shippingStatus === 'inquiry' ? '#6B7280' : task.shippingStatus === 'booked' ? '#3B82F6' : task.shippingStatus === 'loaded' ? '#F59E0B' : task.shippingStatus === 'shipped' ? '#10B981' : '#6B7280'}; color: #fff; font-size: 0.75rem; font-weight: 600; appearance: auto; -webkit-appearance: auto;">
                <option value="inquiry" ${task.shippingStatus === 'inquiry' ? 'selected' : ''} data-color="#6B7280" style="background: #6B7280; color: #fff;">INQUIRY</option>
                <option value="booked" ${task.shippingStatus === 'booked' ? 'selected' : ''} data-color="#3B82F6" style="background: #3B82F6; color: #fff;">BOOKED</option>
                <option value="loaded" ${task.shippingStatus === 'loaded' ? 'selected' : ''} data-color="#F59E0B" style="background: #F59E0B; color: #fff;">LOADED</option>
                <option value="shipped" ${task.shippingStatus === 'shipped' ? 'selected' : ''} data-color="#10B981" style="background: #10B981; color: #fff;">SHIPPED</option>
            </select>
        </div>

        <!-- 2. Cost Info (USD) -->
        <div>
            <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">Cost Info (USD)</div>
            <input type="text" id="detail-cost-info" value="${Helpers.escapeHtml(task.costInfo || '')}" onchange="Render._markModalChanged()" placeholder="0.00" autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
        </div>

        <!-- 3. Booking Ref. -->
        <div>
            <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">Booking Ref.</div>
            <input type="text" id="detail-booking-ref" value="${Helpers.escapeHtml(task.bookingRef || '')}" onchange="Render._markModalChanged()" placeholder="Booking Ref." autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
        </div>

        <!-- 4. BL No. -->
        <div>
            <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">BL No.</div>
            <input type="text" id="detail-bl-number" value="${Helpers.escapeHtml(task.blNumber || '')}" onchange="Render._markModalChanged()" placeholder="BL No." autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
        </div>

        <!-- 5. ETD -->
        <div>
            <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">ETD</div>
            <input type="date" id="detail-etd" value="${formatDateValue(task.etd)}" onchange="Render._markModalChanged()" autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
        </div>

        <!-- 6. ETA -->
        <div>
            <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">ETA</div>
            <input type="date" id="detail-eta" value="${formatDateValue(task.eta)}" onchange="Render._markModalChanged()" autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
        </div>

        <!-- 7. Seal No. -->
        <div>
            <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">Seal No.</div>
            <input type="text" id="detail-seal-nr" value="${Helpers.escapeHtml(task.sealNr || '')}" onchange="Render._markModalChanged()" placeholder="Seal No." autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
        </div>

        <!-- 8. Container No. -->
        <div>
            <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">Container No.</div>
            <input type="text" id="detail-container-nr" value="${Helpers.escapeHtml(task.containerNr || '')}" onchange="Render._markModalChanged()" placeholder="Container No." autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
        </div>

        <!-- 9. Weight (ohne Autocomplete) -->
        <div>
            <div style="font-size: 0.75rem; font-weight: 600; color: var(--text-2); margin-bottom: 4px;">Weight (kg)</div>
            <input type="text" 
                   id="detail-weight" 
                   value="${task.weight || ''}" 
                   onchange="Render._markModalChanged()" 
                   placeholder="kg" 
                   autocomplete="off" 
                   inputmode="numeric" 
                   pattern="[0-9]*" 
                   style="width: 100%; padding: 4px 6px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);"
                   onkeypress="return event.charCode >= 48 && event.charCode <= 57 || event.charCode === 46"
                   oninput="this.value = this.value.replace(/[^0-9.]/g, '')">
        </div>

    </div>
</div>
        </div>

        <div style="display: flex; flex-direction: column; gap: 20px; margin-top: 8px;">
          
          <div>
            <div style="display: flex; justify-content: space-between; align-items: center; min-height: 32px; margin-bottom: 10px;">
              <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-3);">DOCUMENTS</div>
              <button class="btn btn-ghost" onclick="Render._addAttachmentModal('${task.id}'); Render._markModalChanged()" style="padding: 3px 10px; font-size: 0.7rem; border-radius: 5px; cursor: pointer;">+ Add File</button>
            </div>
            <div style="border-radius: 6px; border: 1px solid var(--border); padding: 8px;">
              ${attachmentsHtml}
            </div>
            <input type="file" id="detail-attachment-input-modal" style="display:none" multiple onchange="Render._handleAttachmentUploadModal('${task.id}', this)">
          </div>

          <div>
            <div style="font-size: 0.8rem; font-weight: 700; color: var(--text-3); margin-bottom: 8px;">COMMENTS</div>
            <textarea id="detail-comments" rows="4" onchange="Render._markModalChanged()" placeholder="Interne Notizen, Anmerkungen..." style="width: 100%; padding: 12px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 0.85rem; resize: vertical;" autocomplete="off">${task.commentsText || ''}</textarea>
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border);">
          <div style="display: flex; gap: 8px;">
            <button class="btn btn-danger" onclick="Render._deleteTaskFromDetailModalWithConfirm('${task.id}')">🗑 Löschen</button>
            <button class="btn btn-ghost" onclick="Render._duplicateCurrentTask('${task.id}')">⧉ Duplizieren</button>
          </div>
          <div class="action-right" style="display: flex; gap: 8px;">
            <button class="btn btn-ghost" onclick="Render._closeModalWithConfirm()">Abbrechen</button>
            <button class="btn btn-primary" onclick="Render._saveAndCloseModal('${task.id}')">💾 Speichern</button>
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; margin-top: 12px; padding-top: 10px; font-size: 0.65rem; color: var(--text-3); border-top: 1px solid var(--border);">
          <span>Erstellt: ${formatDisplayDate(task.createdAt)}</span>
          <span>Aktualisiert: ${formatDisplayDate(task.updatedAt)}</span>
        </div>
      </div>
    `;

    if (typeof Components !== 'undefined' && Components.modal) {
      Components.modal(`✏️ ${Helpers.escapeHtml(task.title)}`, modalBody);
    }

    setTimeout(() => {
      const closeAllDropdowns = () => {
        document.querySelectorAll('.status-dropdown-menu, .priority-dropdown-menu').forEach(menu => {
          menu.style.display = 'none';
        });
      };
      
      document.querySelectorAll('.status-dropdown-trigger').forEach(trigger => {
        trigger.addEventListener('click', (e) => {
          e.stopPropagation();
          closeAllDropdowns();
          const menu = trigger.parentElement.querySelector('.status-dropdown-menu');
          if (menu) menu.style.display = 'block';
        });
      });
      
      document.querySelectorAll('.status-dropdown-item').forEach(item => {
        item.addEventListener('click', async (e) => {
          e.stopPropagation();
          const newStatus = item.dataset.status;
          const taskId = item.dataset.taskId;
          if (taskId && newStatus) {
            await Tasks.update(taskId, { status: newStatus });
            Render._markModalChanged();
            Render.openDetailPanel(taskId);
          }
          closeAllDropdowns();
        });
      });
      
      document.querySelectorAll('.priority-dropdown-trigger').forEach(trigger => {
        trigger.addEventListener('click', (e) => {
          e.stopPropagation();
          closeAllDropdowns();
          const menu = trigger.parentElement.querySelector('.priority-dropdown-menu');
          if (menu) menu.style.display = 'block';
        });
      });
      
      document.querySelectorAll('.priority-dropdown-item').forEach(item => {
        item.addEventListener('click', async (e) => {
          e.stopPropagation();
          const newPriority = item.dataset.priority;
          const taskId = item.dataset.taskId;
          if (taskId && newPriority) {
            await Tasks.update(taskId, { priority: newPriority });
            Render._markModalChanged();
            Render.openDetailPanel(taskId);
          }
          closeAllDropdowns();
        });
      });
      
      document.addEventListener('click', closeAllDropdowns);
    }, 100);
  },

  _saveAndCloseModal(taskId) {
    this._saveTaskFromDetailModal(taskId);
    this._resetModalChanges();
    
    if (typeof DB !== 'undefined' && DB.saveAll) {
      DB.saveAll().catch(err => console.warn('DB save error:', err));
    }
    
    if (typeof Components !== 'undefined') {
      Components.closeModal();
    }
  },

  _closeModalWithConfirm() {
    const self = this;
    this._confirmClose({
      save: () => {
        if (this._currentModalTaskId) {
          this._saveTaskFromDetailModal(this._currentModalTaskId);
        }
        this._resetModalChanges();
        if (typeof Components !== 'undefined') Components.closeModal();
      },
      cancel: () => {
        this._resetModalChanges();
        if (typeof Components !== 'undefined') Components.closeModal();
      }
    });
  },

  async _deleteTaskFromDetailModalWithConfirm(taskId) {
    if (typeof Components !== 'undefined' && Components.confirm) {
      Components.confirm('Aufgabe wirklich löschen?', async () => {
        await Tasks.delete(taskId);
        this._resetModalChanges();
        if (typeof Components !== 'undefined') Components.closeModal();
        this.refreshView();
        Components.toast('✅ Task gelöscht', 'success');
      });
    } else {
      if (confirm('Aufgabe wirklich löschen?')) {
        await Tasks.delete(taskId);
        this._resetModalChanges();
        if (typeof Components !== 'undefined') Components.closeModal();
        this.refreshView();
      }
    }
  },

  _duplicateCurrentTask(taskId) {
    if (typeof Tasks !== 'undefined' && Tasks.duplicate) {
      const newTask = Tasks.duplicate(taskId);
      if (newTask) {
        Components.closeModal();
        Components.toast(`✅ Task dupliziert: ${newTask.title}`, 'success');
        Render.refreshView();
      } else {
        Components.toast('Fehler beim Duplizieren', 'error');
      }
    } else {
      Components.toast('Duplizieren nicht verfügbar', 'error');
    }
  },

  closeDetailPanel() {
    if (typeof Components !== 'undefined' && Components.closeModal) {
      Components.closeModal();
    }
  },

  _saveTaskFromDetailModal(taskId) {
    const task = Tasks.getById(taskId);
    if (!task) return;
    
    const newTitle = document.getElementById('detail-task-title')?.value || task.title;
    const newDescription = document.getElementById('detail-description')?.value || task.description;
    const newStartDate = document.getElementById('detail-start-date')?.value || null;
    const newDueDate = document.getElementById('detail-due-date')?.value || null;
    const newDestination = document.getElementById('detail-destination')?.value || '';
    const newEtd = document.getElementById('detail-etd')?.value || null;
    const newEta = document.getElementById('detail-eta')?.value || null;
    const newBlNumber = document.getElementById('detail-bl-number')?.value || '';
    const newComments = document.getElementById('detail-comments')?.value || '';
    const newProjectId = document.getElementById('detail-project-select')?.value || task.projectId;
    const newContainerNr = document.getElementById('detail-container-nr')?.value || '';
    const newSealNr = document.getElementById('detail-seal-nr')?.value || '';
    const newWeight = document.getElementById('detail-weight')?.value || '';
    const newStatusSelect = document.getElementById('detail-status-select')?.value || '';
    
    const subtaskRows = document.querySelectorAll('.subtask-row');
    const updatedSubtasks = [];
    subtaskRows.forEach(row => {
      const cb = row.querySelector('.detail-subtask-cb');
      const titleInput = row.querySelector('.subtask-title-input');
      const dateInput = row.querySelector('.detail-subtask-date');
      const subtaskId = row.dataset.subtaskId;
      
      if (titleInput && titleInput.value.trim()) {
        updatedSubtasks.push({
          id: subtaskId || generateId('st'),
          title: titleInput.value.trim(),
          completed: cb ? cb.checked : false,
          completedDate: dateInput && dateInput.value ? dateInput.value : null
        });
      }
    });
    
    const financialData = {
      downpayment: {
        amount: this._parseAmount(document.getElementById('financial-downpayment-amount')?.value),
        currency: document.getElementById('financial-downpayment-currency')?.value || 'EUR',
        date: document.getElementById('financial-downpayment-date')?.value || null,
        invoiceNo: document.getElementById('financial-downpayment-invoice')?.value || ''
      },
      finalpayment: {
        amount: this._parseAmount(document.getElementById('financial-finalpayment-amount')?.value),
        currency: document.getElementById('financial-finalpayment-currency')?.value || 'EUR',
        date: document.getElementById('financial-finalpayment-date')?.value || null,
        invoiceNo: document.getElementById('financial-finalpayment-invoice')?.value || ''
      },
      packaging: {
        amount: this._parseAmount(document.getElementById('financial-packaging-amount')?.value),
        currency: document.getElementById('financial-packaging-currency')?.value || 'EUR',
        date: document.getElementById('financial-packaging-date')?.value || null,
        invoiceNo: document.getElementById('financial-packaging-invoice')?.value || ''
      },
      shippingCosts: {
        amount: this._parseAmount(document.getElementById('financial-shipping-amount')?.value),
        currency: document.getElementById('financial-shipping-currency')?.value || 'EUR',
        date: document.getElementById('financial-shipping-date')?.value || null,
        invoiceNo: document.getElementById('financial-shipping-invoice')?.value || ''
      },
      trailCosts: {
        amount: this._parseAmount(document.getElementById('financial-trail-amount')?.value),
        currency: document.getElementById('financial-trail-currency')?.value || 'EUR',
        date: document.getElementById('financial-trail-date')?.value || null,
        invoiceNo: document.getElementById('financial-trail-invoice')?.value || ''
      },
      warehouse: {
        amount: this._parseAmount(document.getElementById('financial-warehouse-amount')?.value),
        currency: document.getElementById('financial-warehouse-currency')?.value || 'EUR',
        date: document.getElementById('financial-warehouse-date')?.value || null,
        invoiceNo: document.getElementById('financial-warehouse-invoice')?.value || ''
      }
    };
    
    Tasks.update(taskId, {
      title: newTitle,
      description: newDescription,
      startDate: newStartDate,
      dueDate: newDueDate,
      destination: newDestination,
      etd: newEtd,
      eta: newEta,
      blNumber: newBlNumber,
      commentsText: newComments,
      projectId: newProjectId,
      containerNr: newContainerNr,
      sealNr: newSealNr,
      weight: newWeight,
      statusSelect: newStatusSelect,
      financialData: financialData,
      subtasks: updatedSubtasks
    });
    
    if (updatedSubtasks.length > 0) {
      const completedCount = updatedSubtasks.filter(s => s.completed).length;
      const percent = Math.round((completedCount / updatedSubtasks.length) * 100);
      Tasks.update(taskId, { completionPercentage: percent });
    }
    
    if (typeof Components !== 'undefined') {
      Components.toast('Task gespeichert ✓', 'success');
    }
    this.refreshView();
  },

  _addSubtaskModal(taskId) {
    const task = Tasks.getById(taskId);
    if (task) {
      if (!task.subtasks) task.subtasks = [];
      const newNumber = task.subtasks.length + 1;
      task.subtasks.push({
        id: generateId('st'),
        title: `${newNumber}. Neue Subtask`,
        completed: false,
        completedDate: null
      });
      Tasks.update(taskId, { subtasks: task.subtasks });
      this.openDetailPanel(taskId);
    }
  },

  _addAttachmentModal(taskId) {
    const input = document.getElementById('detail-attachment-input-modal');
    if (input) {
      input.click();
    }
  },

  async _handleAttachmentUploadModal(taskId, input) {
    const files = input.files;
    if (!files || files.length === 0) return;

    const user = await getCurrentUser();
    if (!user) {
      Components.toast('❌ Bitte zuerst einloggen!', 'error');
      return;
    }

    for (const file of files) {
      if (file.size > 20 * 1024 * 1024) {
        Components.toast(`Datei ${file.name} zu groß (max 20MB)`, 'error');
        continue;
      }

      try {
        const filePath = `${user.id}/tasks/${taskId}/${file.name}`;
        const { error: uploadError } = await window._supabase
          .storage
          .from('documents')
          .upload(filePath, file, {
            cacheControl: '3600',
            upsert: true
          });

        if (uploadError) throw uploadError;

        const attachment = {
          id: generateId('att'),
          name: file.name,
          size: file.size,
          type: file.type,
          path: filePath,
          uploadedAt: new Date().toISOString()
        };

        const task = Tasks.getById(taskId);
        if (!task) {
          Components.toast('Task nicht gefunden', 'error');
          return;
        }

        if (!task.attachments) task.attachments = [];
        task.attachments.push(attachment);

        await Tasks.update(taskId, { attachments: task.attachments });

        Components.toast(`✓ ${file.name} hinzugefügt`, 'success');
        this.openDetailPanel(taskId);

      } catch (err) {
        console.error('Upload error:', err);
        Components.toast(`Fehler bei ${file.name}: ${err.message}`, 'error');
      }
    }
    input.value = '';
  },

  async _updateAttachmentDescription(input) {
    const attachmentId = input.dataset.attachmentId;
    const taskId = input.dataset.taskId;
    const newDescription = input.value;
    
    const task = Tasks.getById(taskId);
    if (!task || !task.attachments) return;
    
    const attachment = task.attachments.find(a => a.id === attachmentId);
    if (!attachment) return;
    
    attachment.description = newDescription;
    await Tasks.update(taskId, { attachments: task.attachments });
    Components.toast('Beschreibung gespeichert ✓', 'success');
  },

  async _removeAttachment(attachmentId, taskId) {
    Components.confirm('Datei wirklich entfernen?', async () => {
      const task = Tasks.getById(taskId);
      if (!task || !task.attachments) return;

      const attachment = task.attachments.find(a => a.id === attachmentId);
      if (!attachment) return;

      try {
        const user = await getCurrentUser();
        if (user && attachment.path) {
          const { error } = await window._supabase
            .storage
            .from('documents')
            .remove([attachment.path]);
          if (error) console.warn('Storage-Löschfehler:', error);
        }
      } catch (err) {
        console.warn('Fehler beim Löschen aus Storage:', err);
      }

      task.attachments = task.attachments.filter(a => a.id !== attachmentId);
      await Tasks.update(taskId, { attachments: task.attachments });

      this._markModalChanged();
      this.openDetailPanel(taskId);
      Components.toast('✅ Datei gelöscht', 'success');
    });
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

  _deleteSubtask(taskId, subtaskId) {
    const task = Tasks.getById(taskId);
    if (task && task.subtasks) {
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
      this.openDetailPanel(taskId);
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
        this.openDetailPanel(taskId);
      }
    }
  },

  _toggleDetailSubtask(checkbox) {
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
        
        const completedCount = task.subtasks.filter(s => s.completed).length;
        const percent = Math.round((completedCount / task.subtasks.length) * 100);
        Tasks.update(taskId, { completionPercentage: percent });
        
        if (typeof Components !== 'undefined') {
          Components.toast(checkbox.checked ? '✅ Subtask erledigt' : '↩️ Subtask reaktiviert', 'info');
        }
      }
    }
  }

};