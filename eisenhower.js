/* views/eisenhower.js — Eisenhower Priority Matrix (2×2 Grid) */

const EisenhowerView = {

  render() {
    const container = document.getElementById('view-container');
    if (!container) return;

    const tasks = AppState.tasks || [];

    // Hilfsfunktion: Ist die Aufgabe wichtig? (basierend auf Priorität)
    const isImportant = (task) => {
      return task.priority === 'critical' || task.priority === 'high';
    };

    // Hilfsfunktion: Ist die Aufgabe dringend? (basierend auf Fälligkeitsdatum)
    const isUrgent = (task) => {
      if (!task.dueDate) return false;
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      const dueDate = new Date(task.dueDate);
      dueDate.setHours(0, 0, 0, 0);
      const daysDiff = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
      return daysDiff <= 3; // Dringend, wenn in den nächsten 3 Tagen fällig
    };

    // Quadranten definieren
    const quadrants = {
      doFirst: {
        title: 'Do First',
        subtitle: 'Urgent & Important',
        action: 'Do these right away',
        color: '#EF4444',
        tasks: []
      },
      schedule: {
        title: 'Schedule',
        subtitle: 'Important, Not Urgent',
        action: 'Block time on your calendar',
        color: '#F59E0B',
        tasks: []
      },
      delegate: {
        title: 'Delegate',
        subtitle: 'Urgent, Not Important',
        action: 'Assign to someone else',
        color: '#10B981',
        tasks: []
      },
      eliminate: {
        title: 'Eliminate',
        subtitle: 'Not Urgent & Not Important',
        action: 'Drop these entirely',
        color: '#6B7280',
        tasks: []
      }
    };

    // Tasks in Quadranten einteilen
    tasks.forEach(task => {
      if (task.status === 'done') {
        quadrants.eliminate.tasks.push(task);
        return;
      }

      const important = isImportant(task);
      const urgent = isUrgent(task);

      if (important && urgent) {
        quadrants.doFirst.tasks.push(task);
      } else if (important && !urgent) {
        quadrants.schedule.tasks.push(task);
      } else if (!important && urgent) {
        quadrants.delegate.tasks.push(task);
      } else {
        quadrants.eliminate.tasks.push(task);
      }
    });

    // Task-Karte rendern
    const renderTaskCard = (task) => {
      const statusCfg = CONFIG.STATUSES[task.status] || CONFIG.STATUSES.todo;
      let dueInfo = '';
      if (task.dueDate) {
        const today = new Date();
        today.setHours(0, 0, 0, 0);
        const dueDate = new Date(task.dueDate);
        dueDate.setHours(0, 0, 0, 0);
        const daysDiff = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
        if (daysDiff < 0) {
          dueInfo = `<span style="font-size: 0.65rem; color: #EF4444;">${Math.abs(daysDiff)}d overdue</span>`;
        } else if (daysDiff === 0) {
          dueInfo = `<span style="font-size: 0.65rem; color: #F59E0B;">Due today</span>`;
        } else {
          dueInfo = `<span style="font-size: 0.65rem; color: var(--text-3);">${daysDiff}d left</span>`;
        }
      }

      return `
        <div class="eisenhower-task" onclick="if(typeof DetailModal !== 'undefined') DetailModal.open('${task.id}')" style="background: var(--surface); border-radius: 8px; padding: 10px; margin-bottom: 8px; cursor: pointer; border-left: 3px solid ${statusCfg.color}; box-shadow: 0 1px 2px rgba(0,0,0,0.05); transition: transform 0.1s;">
          <div style="font-weight: 600; font-size: 0.8rem; margin-bottom: 4px;">${Helpers.escapeHtml(task.title)}</div>
          <div style="display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 6px; margin-top: 6px;">
            <span style="font-size: 0.65rem; padding: 2px 6px; background: ${statusCfg.color}20; border-radius: 4px; color: ${statusCfg.color};">${statusCfg.label}</span>
            ${dueInfo}
          </div>
        </div>
      `;
    };

    // Quadranten-HTML
    const renderQuadrant = (key, q) => {
      const tasksHtml = q.tasks.length === 0 
        ? '<div style="text-align: center; padding: 20px; color: var(--text-3); font-size: 0.75rem;">No tasks</div>'
        : q.tasks.map(t => renderTaskCard(t)).join('');

      return `
        <div class="eisenhower-quadrant" style="background: var(--surface); border-radius: 12px; border: 1px solid var(--border); overflow: hidden; display: flex; flex-direction: column; height: 100%;">
          <div class="quadrant-header" style="background: ${q.color}; padding: 12px; color: white;">
            <div style="font-weight: 700; font-size: 0.9rem;">${q.title}</div>
            <div style="font-size: 0.7rem; opacity: 0.9;">${q.subtitle}</div>
            <div style="font-size: 0.65rem; margin-top: 4px; opacity: 0.8;">→ ${q.action}</div>
          </div>
          <div class="quadrant-tasks" style="flex: 1; padding: 12px; overflow-y: auto; max-height: 400px;">
            ${tasksHtml}
          </div>
        </div>
      `;
    };

    // 2×2 Grid Layout
    const html = `
      <div class="eisenhower-wrapper" style="padding: 16px; height: calc(100vh - 100px); display: flex; flex-direction: column;">
        <div style="margin-bottom: 16px;">
          <h2 style="font-size: 1.2rem; font-weight: 700; margin-bottom: 4px;">🧭 Eisenhower Priority Matrix</h2>
          <p style="font-size: 0.75rem; color: var(--text-3);">Sort tasks by urgency and importance to focus on what matters most.</p>
        </div>

        <!-- Achsen-Beschriftungen -->
        <div style="display: flex; justify-content: space-between; margin-bottom: 8px; padding: 0 20px;">
          <div style="flex: 1; text-align: center; font-size: 0.7rem; font-weight: 600; color: var(--text-2);">↗ IMPORTANCE</div>
          <div style="flex: 1; text-align: center; font-size: 0.7rem; font-weight: 600; color: var(--text-2);"></div>
        </div>

        <!-- 2×2 Grid -->
        <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 20px; flex: 1;">
          ${renderQuadrant('doFirst', quadrants.doFirst)}
          ${renderQuadrant('schedule', quadrants.schedule)}
          ${renderQuadrant('delegate', quadrants.delegate)}
          ${renderQuadrant('eliminate', quadrants.eliminate)}
        </div>

        <!-- Achsen-Beschriftungen unten -->
        <div style="display: flex; justify-content: space-between; margin-top: 12px; padding: 0 20px;">
          <div style="flex: 1; text-align: center; font-size: 0.7rem; font-weight: 600; color: var(--text-2);">← URGENCY</div>
          <div style="flex: 1; text-align: center; font-size: 0.7rem; font-weight: 600; color: var(--text-2);"></div>
        </div>

        <div style="margin-top: 12px; text-align: center; font-size: 0.65rem; color: var(--text-3);">
          💡 Click on any task to open details
        </div>
      </div>
    `;

    container.innerHTML = html;
  }

};