/* views/kanban.js — Kanban board with drag-and-drop + Klick funktioniert (ohne Tasks.update) */

const KanbanView = {

  _dragTaskId: null,
  _wasDragged: false,

  render() {
    // Alle Tasks aus AppState holen
    const allTasks = AppState.tasks || [];
    
    // Filter anwenden
    let filteredTasks = allTasks;
    if (typeof Filters !== 'undefined' && Filters.applyToTasks) {
      filteredTasks = Filters.applyToTasks(allTasks);
    }
    
    const columns = CONFIG.KANBAN_COLUMNS.map(status => ({
      status,
      cfg: CONFIG.STATUSES[status],
      tasks: filteredTasks.filter(t => t.status === status)
    }));

    let html = '<div class="kanban-board">';
    html += columns.map(col => this._renderColumn(col)).join('');
    html += '</div>';
    
    document.getElementById('view-container').innerHTML = html;
    this._bindEvents();
  },

  _renderColumn({ status, cfg, tasks }) {
    const statusLabel = typeof I18n !== 'undefined' ? I18n.translateStatus(status) : cfg.label;
    
    return `
      <div class="kanban-column" data-status="${status}">
        <div class="kanban-col-header">
          <span class="col-dot" style="background:${cfg.color}"></span>
          <span class="col-title">${statusLabel}</span>
          <span class="col-count">${tasks.length}</span>
          <button class="icon-btn" onclick="KanbanView.quickAdd('${status}')" title="Add task">+</button>
        </div>
        <div class="kanban-cards drop-zone" data-status="${status}">
          ${tasks.map(t => this._renderCard(t)).join('')}
          <div class="drop-placeholder hidden"></div>
        </div>
      </div>`;
  },

  _renderCard(task) {
    const project = AppState.projects.find(p => p.id === task.projectId);
    const stProg = Helpers.subtaskProgress(task.subtasks);
    const hasAttachments = task.attachments && task.attachments.length > 0;
    const subtaskPercent = stProg ? stProg.pct : 0;
    
    let dueDateText = '';
    if (task.dueDate) {
      try {
        const dueDate = new Date(task.dueDate);
        if (!isNaN(dueDate.getTime())) {
          const day = dueDate.getDate().toString().padStart(2, '0');
          const month = (dueDate.getMonth() + 1).toString().padStart(2, '0');
          const year = dueDate.getFullYear();
          dueDateText = `${day}.${month}.${year}`;
        }
      } catch(e) {}
    }

    const projectColor = project ? project.color : '#888';
    
    return `
      <div class="kanban-card" draggable="true" data-task-id="${task.id}" style="padding: 10px 12px; cursor: pointer; background: var(--surface); border-radius: 8px; margin-bottom: 8px; border: 1px solid var(--border);">
        
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
          ${project ? `<div style="font-size: 0.7rem; font-weight: 600; color: ${projectColor}; border-left: 2px solid ${projectColor}; padding-left: 6px;">${Helpers.escapeHtml(project.name)}</div>` : '<div></div>'}
          ${dueDateText ? `<div style="font-size: 0.7rem; font-weight: 500; color: var(--text-2);">${dueDateText}</div>` : '<div></div>'}
          <div style="display: flex; align-items: center; gap: 5px;">
            ${hasAttachments ? '<span style="font-size: 0.7rem;">📎</span>' : ''}
            ${stProg ? `<span style="font-size: 0.7rem; background: var(--surface2); color: var(--text-2); padding: 2px 8px; border-radius: 12px; font-weight: 600;">${stProg.done}/${stProg.total}</span>` : ''}
          </div>
        </div>
        
        <!-- TASK-TITEL -->
        <div class="card-title" style="font-size: 1.4rem; font-weight: 700; margin-bottom: 10px; line-height: 1.35; color: var(--text);">
          ${Helpers.escapeHtml(task.title)}
        </div>
        
        <div class="card-subtask-bar" style="height: 3px; background: var(--border); border-radius: 2px; overflow: hidden;">
          <div class="subtask-bar-fill" style="width: ${subtaskPercent}%; height: 100%; background: var(--success); border-radius: 2px;"></div>
        </div>
        
      </div>`;
  },

  _bindEvents() {
    // ─── KARTEN-EVENTS ───
    document.querySelectorAll('.kanban-card').forEach(card => {
      const taskId = card.dataset.taskId;
      
      // ── DRAG ──
      card.addEventListener('dragstart', (e) => {
        this._dragTaskId = taskId;
        this._wasDragged = false;
        e.dataTransfer.effectAllowed = 'move';
        card.classList.add('dragging');
      });
      
      card.addEventListener('drag', (e) => {
        // Wenn die Maus bewegt wurde, war es ein Drag
        if (e.clientX !== 0 || e.clientY !== 0) {
          this._wasDragged = true;
        }
      });
      
      card.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        document.querySelectorAll('.drop-zone').forEach(z => z.classList.remove('drag-over'));
        // Reset nach kurzer Verzögerung
        setTimeout(() => {
          this._wasDragged = false;
        }, 100);
      });
      
      // ── KLICK (nur wenn kein Drag) ──
      card.addEventListener('click', (e) => {
        // Wenn die Maus während des Klicks bewegt wurde, war es ein Drag
        if (this._wasDragged) {
          console.log('🔄 Drag erkannt → Klick ignoriert für Task:', taskId);
          return;
        }
        
        console.log('📋 Kanban-Karte geklickt → Detailansicht öffnen für:', taskId);
        
        // Detailansicht öffnen (über TaskTabs)
        if (typeof TaskTabs !== 'undefined' && TaskTabs.openTask) {
          TaskTabs.openTask(taskId);
        } else if (typeof Render !== 'undefined' && Render.openDetailPanel) {
          Render.openDetailPanel(taskId);
        } else if (typeof DetailModal !== 'undefined') {
          DetailModal.open(taskId);
        }
      });
      
      // ── KONTEXTMENU ──
      card.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        this._contextMenu(e, taskId);
      });
    });

    // ─── DROP-ZONEN EVENTS ───
    document.querySelectorAll('.drop-zone').forEach(zone => {
      zone.addEventListener('dragover', (e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        zone.classList.add('drag-over');
      });
      
      zone.addEventListener('dragleave', (e) => {
        if (!zone.contains(e.relatedTarget)) zone.classList.remove('drag-over');
      });
      
      zone.addEventListener('drop', (e) => {
        e.preventDefault();
        zone.classList.remove('drag-over');
        if (!this._dragTaskId) return;
        
        const newStatus = zone.dataset.status;
        console.log('📦 Task verschoben:', this._dragTaskId, '→', newStatus);
        
        // ─── TASK STATUS AKTUALISIEREN (OHNE Tasks.update) ───
        const task = AppState.tasks.find(t => t.id === this._dragTaskId);
        if (task) {
          // Status direkt im Task-Objekt ändern
          task.status = newStatus;
          
          // In AppState.tasks aktualisieren (falls Referenz verloren geht)
          const index = AppState.tasks.findIndex(t => t.id === this._dragTaskId);
          if (index !== -1) {
            AppState.tasks[index] = task;
          }
          
          // Speichern in localStorage
          if (typeof DB !== 'undefined' && DB.saveAll) {
            DB.saveAll().catch(err => console.warn('DB save error:', err));
          }
          if (typeof App !== 'undefined' && App.scheduleSave) {
            App.scheduleSave();
          }
          if (typeof Tasks !== 'undefined' && Tasks._forceSave) {
            Tasks._forceSave();
          }
          
          console.log('✅ Task-Status aktualisiert:', task.title, '→', newStatus);
        } else {
          console.error('❌ Task nicht gefunden:', this._dragTaskId);
        }
        
        this._dragTaskId = null;
        this._wasDragged = false;
        
        // Neu rendern
        this.render();
        
        if (typeof Components !== 'undefined') {
          const statusLabel = CONFIG.STATUSES[newStatus]?.label || newStatus;
          Components.toast(`Task verschoben → ${statusLabel}`, 'success');
        }
      });
    });
  },

  quickAdd(status) {
    if (typeof Components !== 'undefined' && Components.taskForm) {
      Components.taskForm(null);
      setTimeout(() => {
        const statusSelect = document.querySelector('#task-form [name="status"]');
        if (statusSelect) statusSelect.value = status;
      }, 100);
    }
  },

  _contextMenu(e, taskId) {
    const menu = document.getElementById('context-menu');
    const items = document.getElementById('context-menu-items');
    if (!menu || !items) return;
    
    items.innerHTML = `
      <div class="ctx-item" onclick="Render.openDetailPanel('${taskId}');KanbanView._closeCtx()">Details</div>
      <div class="ctx-item" onclick="Components.taskForm(Tasks.getById('${taskId}'));KanbanView._closeCtx()">Bearbeiten</div>
      <div class="ctx-item" onclick="Tasks.duplicate('${taskId}');KanbanView.render();KanbanView._closeCtx()">Duplizieren</div>
      <div class="ctx-item danger" onclick="Components.deleteTask('${taskId}');KanbanView._closeCtx()">Löschen</div>`;
    
    menu.style.top = e.clientY + 'px';
    menu.style.left = e.clientX + 'px';
    menu.classList.remove('hidden');
    
    setTimeout(() => {
      document.addEventListener('click', this._closeCtx);
    }, 10);
  },

  _closeCtx() {
    const menu = document.getElementById('context-menu');
    if (menu) menu.classList.add('hidden');
    document.removeEventListener('click', KanbanView._closeCtx);
  }

};

window.KanbanView = KanbanView;
console.log('✅ KanbanView geladen (Drag & Drop + Klick funktionieren, ohne Tasks.update)');