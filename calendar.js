/* views/calendar.js — Calendar mit eigenen Einträgen */

const CalendarView = {

  _currentDate: new Date(),
  _storageKey: 'calendar_entries',

  // Eigene Einträge laden
  getEntries() {
    const stored = localStorage.getItem(this._storageKey);
    return stored ? JSON.parse(stored) : [];
  },

  // Eintrag speichern
  saveEntry(entry) {
    const entries = this.getEntries();
    entries.push(entry);
    localStorage.setItem(this._storageKey, JSON.stringify(entries));
    this.render();
  },

  // Eintrag löschen
  deleteEntry(entryId) {
    let entries = this.getEntries();
    entries = entries.filter(e => e.id !== entryId);
    localStorage.setItem(this._storageKey, JSON.stringify(entries));
    this.render();
  },

  render() {
    this._renderCalendar();
  },

  _renderCalendar() {
    const container = document.getElementById('view-container');
    if (!container) return;

    container.style.overflow = 'visible';
    container.style.height = 'auto';
    container.style.display = 'block';

    const tasks = AppState.tasks || [];
    const entries = this.getEntries();
    const year = this._currentDate.getFullYear();
    const month = this._currentDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    let startDay = firstDayOfMonth.getDay();
    let startOffset = startDay === 0 ? 6 : startDay - 1;
    const daysInMonth = new Date(year, month + 1, 0).getDate();

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    // Tasks nach Datum gruppieren
    const tasksByDate = {};
    tasks.forEach(task => {
      if (task.dueDate) {
        const dateKey = task.dueDate.split('T')[0];
        if (!tasksByDate[dateKey]) tasksByDate[dateKey] = [];
        tasksByDate[dateKey].push(task);
      }
    });

    // Eigene Einträge nach Datum gruppieren
    const entriesByDate = {};
    entries.forEach(entry => {
      if (!entriesByDate[entry.date]) entriesByDate[entry.date] = [];
      entriesByDate[entry.date].push(entry);
    });

    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const weekDays = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

    const carbonPattern = `
      background-image: 
        repeating-linear-gradient(0deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 4px),
        repeating-linear-gradient(90deg, rgba(255,255,255,0.03) 0px, rgba(255,255,255,0.03) 1px, transparent 1px, transparent 4px);
    `;

    const cellHeight = '122px';

    let html = `
      <div style="padding: 8px;">
        
        <!-- Navigation + New Entry Button -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px;">
          <div style="display: flex; gap: 8px;">
            <button id="cal-prev" class="btn btn-ghost" style="padding: 4px 8px;">← Prev</button>
            <button id="cal-next" class="btn btn-ghost" style="padding: 4px 8px;">Next →</button>
          </div>
          <h2 style="font-size: 1rem; font-weight: 600;">${monthNames[month]} ${year}</h2>
          <button id="cal-new-entry" class="btn btn-primary" style="padding: 4px 12px;">+ New Entry</button>
        </div>

        <!-- Wochen Tage -->
        <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; margin-bottom: 6px;">
          ${weekDays.map(day => `
            <div style="text-align: center; font-size: 0.75rem; font-weight: 600; color: var(--text-3); padding: 4px;">${day}</div>
          `).join('')}
        </div>

        <!-- Kalender Grid -->
        <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px;">
    `;

    // Leere Kacheln am Anfang
    for (let i = 0; i < startOffset; i++) {
      html += `<div style="background: transparent; border-radius: 6px; padding: 4px; height: ${cellHeight}; opacity: 0;"></div>`;
    }

    // Tage des Monats
    for (let d = 1; d <= daysInMonth; d++) {
      const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      const dayTasks = tasksByDate[dateKey] || [];
      const dayEntries = entriesByDate[dateKey] || [];
      const isToday = today.toISOString().split('T')[0] === dateKey;
      const dayOfWeek = new Date(year, month, d).getDay();
      const isWeekend = (dayOfWeek === 0 || dayOfWeek === 6);

      // Tasks und Entries zusammen anzeigen
      let itemsHtml = '';

      // Eigene Einträge (grün hinterlegt)
      dayEntries.forEach(entry => {
        itemsHtml += `
          <div onclick="CalendarView.deleteEntry('${entry.id}')" 
               style="font-size: 0.75rem; padding: 3px 5px; background: #10B98120; border-radius: 4px; margin-bottom: 3px; cursor: pointer; white-space: normal; word-break: break-word; border-left: 3px solid #10B981;"
               title="Klick zum Löschen">
            📝 ${Helpers.escapeHtml(entry.title)}
          </div>
        `;
      });

      // Tasks (blau/orange hinterlegt)
      dayTasks.forEach(task => {
        const statusColor = CONFIG.STATUSES[task.status]?.color || '#6B7280';
        itemsHtml += `
          <div onclick="DetailModal.open('${task.id}')" 
               style="font-size: 0.75rem; padding: 3px 5px; background: ${statusColor}20; border-radius: 4px; margin-bottom: 3px; cursor: pointer; white-space: normal; word-break: break-word; border-left: 3px solid ${statusColor};"
               title="${Helpers.escapeHtml(task.title)}">
            ✓ ${Helpers.escapeHtml(task.title)}
          </div>
        `;
      });

      if (itemsHtml === '') {
        itemsHtml = '<div style="font-size: 0.7rem; color: var(--text-3); padding: 2px;">—</div>';
      }

      html += `
        <div style="background: ${isToday ? 'var(--primary-light)' : 'var(--surface)'}; border-radius: 6px; padding: 6px; height: ${cellHeight}; display: flex; flex-direction: column; border: 1px solid ${isToday ? 'var(--primary)' : 'var(--border)'}; ${!isToday ? carbonPattern : ''}">
          <div style="font-size: 0.85rem; font-weight: 700; margin-bottom: 4px; color: ${isWeekend ? 'var(--danger)' : 'var(--text)'};">${d}</div>
          <div style="display: flex; flex-direction: column; gap: 3px; overflow-y: auto; flex: 1;">
            ${itemsHtml}
          </div>
        </div>
      `;
    }

    // Leere Kacheln am Ende
    const totalCells = Math.ceil((startOffset + daysInMonth) / 7) * 7;
    const remaining = totalCells - (startOffset + daysInMonth);
    for (let i = 0; i < remaining; i++) {
      html += `<div style="background: transparent; border-radius: 6px; padding: 4px; height: ${cellHeight}; opacity: 0;"></div>`;
    }

    html += `
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Navigation Events
    document.getElementById('cal-prev')?.addEventListener('click', () => {
      this._currentDate.setMonth(this._currentDate.getMonth() - 1);
      this.render();
    });
    document.getElementById('cal-next')?.addEventListener('click', () => {
      this._currentDate.setMonth(this._currentDate.getMonth() + 1);
      this.render();
    });

    // New Entry Button
    document.getElementById('cal-new-entry')?.addEventListener('click', () => {
      this._openEntryModal();
    });
  },

  _openEntryModal() {
  const year = this._currentDate.getFullYear();
  const month = this._currentDate.getMonth();
  const day = this._currentDate.getDate();
  const defaultDate = `${year}-${String(month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;

  const modalBody = `
    <div style="width: 280px; max-width: 90vw; margin: 0 auto;">
      <div style="display: flex; flex-direction: column; gap: 16px;">
        
        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
          <label style="font-weight: 700; font-size: 1rem;">📝 Titel / Notiz</label>
          <input type="text" id="entry-title" class="form-input" placeholder="z. B. Meeting mit Team" style="width: 100%; padding: 8px 10px; border-radius: 6px;">
        </div>
        
        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
          <label style="font-weight: 700; font-size: 1rem;">📅 Datum</label>
          <input type="date" id="entry-date" class="form-input" value="${defaultDate}" style="width: 100%; padding: 8px 10px; border-radius: 6px;">
        </div>
        
        <div class="form-group" style="display: flex; flex-direction: column; gap: 8px;">
          <label style="font-weight: 700; font-size: 1rem;">📄 Beschreibung (optional)</label>
          <textarea id="entry-desc" class="form-input" rows="4" placeholder="Details zum Eintrag..." style="width: 100%; padding: 8px 10px; border-radius: 6px; resize: vertical;"></textarea>
        </div>
        
        <div class="modal-actions" style="display: flex; justify-content: flex-end; gap: 12px; margin-top: 8px;">
          <button class="btn btn-ghost" onclick="Components.closeModal()" style="padding: 6px 12px;">Abbrechen</button>
          <button class="btn btn-primary" id="save-entry-btn" style="padding: 6px 12px;">Speichern</button>
        </div>
      </div>
    </div>
  `;

  Components.modal('📅 Neuer Kalendereintrag', modalBody);

  document.getElementById('save-entry-btn')?.addEventListener('click', () => {
    const title = document.getElementById('entry-title')?.value.trim();
    const date = document.getElementById('entry-date')?.value;
    const desc = document.getElementById('entry-desc')?.value || '';

    if (!title) {
      Components.toast('Bitte einen Titel eingeben', 'warning');
      return;
    }
    if (!date) {
      Components.toast('Bitte ein Datum auswählen', 'warning');
      return;
    }

    const newEntry = {
      id: generateId('cal'),
      title: title,
      description: desc,
      date: date,
      createdAt: new Date().toISOString()
    };

    this.saveEntry(newEntry);
    Components.closeModal();
    Components.toast('Eintrag gespeichert ✓', 'success');
  });
}
};