/* views/dashboard.js — analytics dashboard (kompatibel mit deiner App) */

const DashboardView = {

  render() {
    const tasks = AppState.tasks || [];
    const projects = AppState.projects || [];
    const users = AppState.users || [];
    const now = new Date();

    const done = tasks.filter(t => t.status === 'done');
    const open = tasks.filter(t => t.status !== 'done');
    const overdue = tasks.filter(t => t.dueDate && new Date(t.dueDate) < now && t.status !== 'done');
    const thisWeek = tasks.filter(t => {
      if (!t.dueDate) return false;
      const d = new Date(t.dueDate);
      const e = new Date(now); e.setDate(e.getDate() + 7);
      return d >= now && d <= e;
    });
    const compPct = tasks.length ? Math.round(done.length / tasks.length * 100) : 0;

    const container = document.getElementById('view-container');
    if (!container) return;

    container.innerHTML = `
      <div class="dash-wrapper" style="padding: 16px;">
        <div id="dash-tooltip" class="dash-tooltip hidden" style="position: fixed; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 6px 12px; font-size: 0.75rem; box-shadow: var(--shadow-md); z-index: 1000; pointer-events: none;"></div>

        <div class="kpi-grid" style="display: grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap: 16px; margin-bottom: 24px;">
          ${this._kpi('📁', 'all', 'Projekte', projects.length, '#4A90E2')}
          ${this._kpi('📋', 'open', 'Offene Tasks', open.length, '#F59E0B')}
          ${this._kpi('✅', 'done', 'Abgeschlossen', compPct + '%', '#10B981')}
          ${this._kpi('⚠️', 'overdue', 'Überfällig', overdue.length, '#EF4444')}
          ${this._kpi('📅', 'thisWeek', 'Fällig diese Woche', thisWeek.length, '#8B5CF6')}
          ${this._kpi('👥', 'team', 'Teammitglieder', users.length, '#3B82F6')}
        </div>

        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin-bottom: 20px;">
          <div class="chart-card" style="background: var(--surface); border-radius: 12px; padding: 16px; border: 1px solid var(--border);">
            <h3 style="font-size: 0.9rem; font-weight: 700; margin-bottom: 12px;">📊 Status-Verteilung</h3>
            ${this._statusDonut(tasks)}
          </div>
          <div class="chart-card" style="background: var(--surface); border-radius: 12px; padding: 16px; border: 1px solid var(--border);">
            <h3 style="font-size: 0.9rem; font-weight: 700; margin-bottom: 12px;">⚡ Prioritäten</h3>
            ${this._priorityBar(tasks)}
          </div>
          <div class="chart-card" style="background: var(--surface); border-radius: 12px; padding: 16px; border: 1px solid var(--border);">
            <h3 style="font-size: 0.9rem; font-weight: 700; margin-bottom: 12px;">👥 Team-Auslastung</h3>
            ${this._workloadBar(tasks, users)}
          </div>
        </div>

        <div class="chart-card" style="background: var(--surface); border-radius: 12px; padding: 16px; border: 1px solid var(--border); margin-bottom: 20px;">
          <h3 style="font-size: 0.9rem; font-weight: 700; margin-bottom: 12px;">📈 Projekt-Fortschritt</h3>
          ${this._projectProgress(projects, tasks)}
        </div>

        <div class="chart-card" style="background: var(--surface); border-radius: 12px; padding: 16px; border: 1px solid var(--border);">
          <h3 style="font-size: 0.9rem; font-weight: 700; margin-bottom: 12px;">⚠️ Engpässe</h3>
          ${this._bottlenecks(tasks)}
        </div>
      </div>
    `;

    this._bindChartEvents();
  },

  _kpi(icon, key, label, value, color) {
    return `
      <div class="kpi-card" data-kpi="${key}" onclick="DashboardView._kpiClick('${key}')" style="background: var(--surface); border-radius: 12px; padding: 12px; border-left: 4px solid ${color}; cursor: pointer;">
        <div style="display: flex; justify-content: space-between; align-items: center;">
          <div>
            <div style="font-size: 1.4rem; font-weight: 700; color: ${color};">${value}</div>
            <div style="font-size: 0.7rem; color: var(--text-3);">${label}</div>
          </div>
          <div style="font-size: 1.5rem;">${icon}</div>
        </div>
      </div>`;
  },

  _kpiClick(key) {
    switch (key) {
      case 'open':
        Render.switchView('kanban');
        Components.toast('Kanban-Ansicht geöffnet', 'info');
        break;
      case 'done':
        if (typeof Filters !== 'undefined') Filters.set('status', 'done');
        Render.switchView('kanban');
        Components.toast('Abgeschlossene Tasks gefiltert', 'success');
        break;
      case 'overdue':
        Render.switchView('kanban');
        Components.toast('Überfällige Tasks anzeigen', 'warning');
        break;
      case 'thisWeek':
        Render.switchView('kanban');
        Components.toast('Diese Woche fällige Tasks', 'info');
        break;
      default:
        break;
    }
  },

  _statusDonut(tasks) {
    if (!tasks.length) return '<div style="text-align: center; padding: 20px;">Keine Daten</div>';
    const segments = Object.entries(CONFIG.STATUSES).map(([k, v]) => ({
      key: k, label: v.label, color: v.color,
      count: tasks.filter(t => t.status === k).length
    })).filter(s => s.count > 0);

    const total = tasks.length;
    const cx = 80, cy = 80, R = 64, r = 40;
    let angle = -Math.PI / 2;
    let paths = '';
    let legend = '';

    segments.forEach(({ key, label, color, count }) => {
      const pct = Math.round(count / total * 100);
      const sweep = (count / total) * 2 * Math.PI;
      const a2 = angle + sweep;
      const x1 = cx + R * Math.cos(angle), y1 = cy + R * Math.sin(angle);
      const x2 = cx + R * Math.cos(a2), y2 = cy + R * Math.sin(a2);
      const i1 = cx + r * Math.cos(angle), j1 = cy + r * Math.sin(angle);
      const i2 = cx + r * Math.cos(a2), j2 = cy + r * Math.sin(a2);
      const lg = sweep > Math.PI ? 1 : 0;
      paths += `<path class="donut-seg"
        d="M ${i1} ${j1} L ${x1} ${y1} A ${R} ${R} 0 ${lg} 1 ${x2} ${y2} L ${i2} ${j2} A ${r} ${r} 0 ${lg} 0 ${i1} ${j1}"
        fill="${color}" stroke="white" stroke-width="2.5"
        data-label="${label}" data-count="${count}" data-pct="${pct}" data-status="${key}">
        <title>${label}: ${count} Tasks (${pct}%)</title>
      </path>`;
      legend += `<div onclick="DashboardView._filterStatus('${key}')" style="display: flex; align-items: center; gap: 6px; font-size: 0.7rem; cursor: pointer;">
        <span style="width: 10px; height: 10px; border-radius: 50%; background: ${color};"></span>
        <span style="flex:1;">${label}</span>
        <strong>${count}</strong>
        <span style="color: var(--text-3);">${pct}%</span>
      </div>`;
      angle = a2;
    });

    return `<div style="display: flex; gap: 16px; align-items: center; flex-wrap: wrap;">
      <div style="position: relative; width: 160px; height: 160px;">
        <svg width="160" height="160" viewBox="0 0 160 160">
          ${paths}
          <text x="80" y="74" text-anchor="middle" font-size="24" font-weight="800" fill="var(--text)">${total}</text>
          <text x="80" y="91" text-anchor="middle" font-size="10" fill="var(--text-3)">Tasks</text>
        </svg>
      </div>
      <div style="flex:1; display: flex; flex-direction: column; gap: 6px;">${legend}</div>
    </div>`;
  },

  _filterStatus(status) {
    if (typeof Filters !== 'undefined') Filters.set('status', status);
    Render.switchView('kanban');
    Components.toast(`Status: ${CONFIG.STATUSES[status]?.label || status} gefiltert`, 'info');
  },

  _priorityBar(tasks) {
    if (!tasks.length) return '<div style="text-align: center; padding: 20px;">Keine Daten</div>';
    const data = Object.entries(CONFIG.PRIORITIES).map(([k, v]) => ({
      key: k, label: v.label, color: v.color,
      count: tasks.filter(t => t.priority === k).length
    }));
    const max = Math.max(...data.map(d => d.count), 1);

    let bars = '';
    data.forEach(({ key, label, color, count }) => {
      const pct = Math.round(count / tasks.length * 100);
      bars += `
        <div onclick="DashboardView._filterPriority('${key}')" style="cursor: pointer; margin-bottom: 12px;">
          <div style="display: flex; justify-content: space-between; font-size: 0.7rem; margin-bottom: 4px;">
            <span>${label}</span>
            <span>${count} (${pct}%)</span>
          </div>
          <div style="background: var(--border); border-radius: 4px; height: 8px; overflow: hidden;">
            <div style="width: ${(count / max) * 100}%; height: 100%; background: ${color}; border-radius: 4px;"></div>
          </div>
        </div>
      `;
    });
    return `<div>${bars}</div>`;
  },

  _filterPriority(priority) {
    if (typeof Filters !== 'undefined') Filters.set('priority', priority);
    Render.switchView('kanban');
    Components.toast(`Priorität: ${CONFIG.PRIORITIES[priority]?.label || priority} gefiltert`, 'info');
  },

  _workloadBar(tasks, users) {
    if (!users.length) return '<div style="text-align: center; padding: 20px;">Keine Teammitglieder</div>';
    const data = users.map(u => ({
      id: u.id,
      name: u.name.split(' ')[0],
      color: u.color || '#4A90E2',
      total: tasks.filter(t => t.assignedTo && t.assignedTo.includes(u.id)).length
    })).sort((a, b) => b.total - a.total);

    const max = Math.max(...data.map(d => d.total), 1);

    let bars = '';
    data.forEach(({ id, name, color, total }) => {
      const width = (total / max) * 100;
      bars += `
        <div onclick="DashboardView._filterAssignee('${id}')" style="cursor: pointer; margin-bottom: 12px;">
          <div style="display: flex; justify-content: space-between; font-size: 0.7rem; margin-bottom: 4px;">
            <span>${Helpers.escapeHtml(name)}</span>
            <span>${total} Tasks</span>
          </div>
          <div style="background: var(--border); border-radius: 4px; height: 8px; overflow: hidden;">
            <div style="width: ${width}%; height: 100%; background: ${color}; border-radius: 4px;"></div>
          </div>
        </div>
      `;
    });
    return `<div>${bars}</div>`;
  },

  _filterAssignee(userId) {
    if (typeof Filters !== 'undefined') Filters.set('assignedTo', userId);
    Render.switchView('kanban');
    const user = AppState.users.find(u => u.id === userId);
    Components.toast(`Mitglied: ${user?.name || ''} gefiltert`, 'info');
  },

  _projectProgress(projects, tasks) {
    if (!projects.length) return '<div style="text-align: center; padding: 20px;">Keine Projekte</div>';
    const rows = projects.map(p => {
      const pts = tasks.filter(t => t.projectId === p.id);
      const done = pts.filter(t => t.status === 'done').length;
      const pct = pts.length ? Math.round(done / pts.length * 100) : 0;
      return `
        <div onclick="DashboardView._filterProject('${p.id}')" style="cursor: pointer; margin-bottom: 12px;">
          <div style="display: flex; justify-content: space-between; font-size: 0.7rem; margin-bottom: 4px;">
            <span><span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background: ${p.color}; margin-right: 6px;"></span>${Helpers.escapeHtml(p.name)}</span>
            <span>${done}/${pts.length} (${pct}%)</span>
          </div>
          <div style="background: var(--border); border-radius: 4px; height: 8px; overflow: hidden;">
            <div style="width: ${pct}%; height: 100%; background: ${p.color}; border-radius: 4px;"></div>
          </div>
        </div>
      `;
    });
    return `<div>${rows.join('')}</div>`;
  },

  _filterProject(projectId) {
    if (typeof Filters !== 'undefined') Filters.set('projectId', projectId);
    Render.switchView('kanban');
    const project = AppState.projects.find(p => p.id === projectId);
    Components.toast(`Projekt: ${project?.name || ''} gefiltert`, 'info');
  },

  _bottlenecks(tasks) {
    const cutoff = new Date(); cutoff.setDate(cutoff.getDate() - 3);
    const stuck = tasks.filter(t =>
      (t.status === 'review' || t.status === 'blocked') &&
      new Date(t.updatedAt || t.createdAt) < cutoff
    );
    if (!stuck.length) return '<div style="text-align: center; padding: 20px;">Keine Engpässe</div>';

    return `<div style="display: flex; flex-direction: column; gap: 8px;">
      ${stuck.map(t => {
        const proj = AppState.projects.find(p => p.id === t.projectId);
        const days = Math.floor((new Date() - new Date(t.updatedAt || t.createdAt)) / 864e5);
        return `
          <div onclick="if(typeof DetailModal !== 'undefined') DetailModal.open('${t.id}')" style="cursor: pointer; display: flex; align-items: center; gap: 12px; padding: 10px; background: var(--surface2); border-radius: 8px;">
            <span style="font-size: 0.7rem; font-weight: 600; color: var(--text-2);">${CONFIG.STATUSES[t.status]?.label || t.status}</span>
            <span style="flex: 1; font-weight: 500;">${Helpers.escapeHtml(t.title)}</span>
            ${proj ? `<span style="font-size: 0.7rem; padding: 2px 6px; background: ${proj.color}20; border-radius: 12px;">${Helpers.escapeHtml(proj.name)}</span>` : ''}
            <span style="font-size: 0.7rem; color: #EF4444;">${days} Tage</span>
          </div>
        `;
      }).join('')}
    </div>`;
  },

  _bindChartEvents() {
    const tip = document.getElementById('dash-tooltip');
    if (!tip) return;

    const showTip = (e, html) => {
      tip.innerHTML = html;
      tip.classList.remove('hidden');
      tip.style.left = (e.clientX + 14) + 'px';
      tip.style.top = (e.clientY - 44) + 'px';
    };
    const hideTip = () => tip.classList.add('hidden');

    document.querySelectorAll('.donut-seg').forEach(el => {
      el.addEventListener('mouseenter', e => showTip(e, `<b>${el.dataset.label}</b>: ${el.dataset.count} Tasks (${el.dataset.pct}%)`));
      el.addEventListener('mouseleave', hideTip);
      el.style.cursor = 'pointer';
    });
  }

};