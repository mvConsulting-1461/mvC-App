// ============================================================
// FINANCIALS MODULE - Basierend auf deinem funktionierenden Code
// ============================================================

const FinancialsView = {

  render() {
    const container = document.getElementById('view-container');
    if (!container) return;

    // Daten aus AppState laden (wie in deinem Original)
    const tasks = AppState?.tasks || [];
    const projects = AppState?.projects || [];

    if (tasks.length === 0) {
      container.innerHTML = `
        <div style="padding: 16px;">
          <h2 style="margin-bottom: 20px; font-size: 1.2rem; font-weight: 700;">📊 Financial Overview</h2>
          <div style="text-align: center; padding: 40px; color: var(--text-3);">
            <div style="font-size: 3rem; margin-bottom: 16px;">💰</div>
            <p>Keine Tasks vorhanden</p>
            <p style="font-size: 0.85rem;">Füge Finanzdaten in den Tasks hinzu, um sie hier zu sehen.</p>
          </div>
        </div>
      `;
      return;
    }

    const formatCurrency = (value) => {
      const num = parseFloat(value);
      if (isNaN(num) || num === 0) return '—';
      return num.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €';
    };

    const getProjectName = (projectId) => {
      const project = projects.find(p => p.id === projectId);
      return project ? project.name : '—';
    };

    // Gesamtsummen berechnen
    let totalDownpayment = 0;
    let totalFinalpayment = 0;
    let totalPackaging = 0;
    let totalShipping = 0;
    let totalTrail = 0;
    let totalWarehouse = 0;
    let grandTotal = 0;

    // Projekt-Zusammenfassung
    const projectMap = new Map();

    tasks.forEach(task => {
      const fd = task.financialData || {};
      const down = parseFloat(fd.downpayment?.amount) || 0;
      const finalp = parseFloat(fd.finalpayment?.amount) || 0;
      const pack = parseFloat(fd.packaging?.amount) || 0;
      const ship = parseFloat(fd.shippingCosts?.amount) || 0;
      const trail = parseFloat(fd.trailCosts?.amount) || 0;
      const warehouse = parseFloat(fd.warehouse?.amount) || 0;

      totalDownpayment += down;
      totalFinalpayment += finalp;
      totalPackaging += pack;
      totalShipping += ship;
      totalTrail += trail;
      totalWarehouse += warehouse;
      grandTotal += down + finalp + pack + ship + trail + warehouse;

      // Projekt-Daten sammeln
      const projectId = task.projectId;
      if (projectId) {
        if (!projectMap.has(projectId)) {
          projectMap.set(projectId, {
            id: projectId,
            name: getProjectName(projectId),
            downpayment: 0,
            finalpayment: 0,
            packaging: 0,
            shipping: 0,
            trail: 0,
            warehouse: 0,
            total: 0
          });
        }
        const proj = projectMap.get(projectId);
        proj.downpayment += down;
        proj.finalpayment += finalp;
        proj.packaging += pack;
        proj.shipping += ship;
        proj.trail += trail;
        proj.warehouse += warehouse;
        proj.total += down + finalp + pack + ship + trail + warehouse;
      }
    });

    // Tabellenzeilen für Tasks
    const taskRows = tasks.map(task => {
      const fd = task.financialData || {};
      const down = formatCurrency(fd.downpayment?.amount);
      const finalp = formatCurrency(fd.finalpayment?.amount);
      const pack = formatCurrency(fd.packaging?.amount);
      const ship = formatCurrency(fd.shippingCosts?.amount);
      const trail = formatCurrency(fd.trailCosts?.amount);
      const warehouse = formatCurrency(fd.warehouse?.amount);
      
      const total = (parseFloat(fd.downpayment?.amount) || 0) +
                    (parseFloat(fd.finalpayment?.amount) || 0) +
                    (parseFloat(fd.packaging?.amount) || 0) +
                    (parseFloat(fd.shippingCosts?.amount) || 0) +
                    (parseFloat(fd.trailCosts?.amount) || 0) +
                    (parseFloat(fd.warehouse?.amount) || 0);
      const totalFormatted = formatCurrency(total);

      return `
        <tr class="financial-task-row" data-task-id="${task.id}" style="border-bottom: 1px solid var(--border); cursor: pointer; transition: background 0.2s;">
          <td style="padding: 10px; font-weight: 500;">${Helpers.escapeHtml(task.title)}</td>
          <td style="padding: 10px;">${Helpers.escapeHtml(getProjectName(task.projectId))}</td>
          <td style="padding: 10px; text-align: right;">${down}</td>
          <td style="padding: 10px; text-align: right;">${finalp}</td>
          <td style="padding: 10px; text-align: right;">${pack}</td>
          <td style="padding: 10px; text-align: right;">${ship}</td>
          <td style="padding: 10px; text-align: right;">${trail}</td>
          <td style="padding: 10px; text-align: right;">${warehouse}</td>
          <td style="padding: 10px; text-align: right; font-weight: 700;">${totalFormatted}</td>
        </tr>
      `;
    }).join('');

    // Projekt-Zusammenfassung (für die Tabelle unten)
    const projectRows = Array.from(projectMap.values())
      .sort((a, b) => a.name.localeCompare(b.name))
      .map(proj => {
        const total = proj.total || 0;
        const hasValue = total > 0 || proj.downpayment > 0 || proj.finalpayment > 0 || 
                         proj.packaging > 0 || proj.shipping > 0 || proj.trail > 0 || 
                         proj.warehouse > 0;
        return `
          <tr class="project-row ${hasValue ? 'has-values' : ''}" data-project-id="${proj.id}" style="border-bottom: 1px solid var(--border); cursor: pointer; transition: background 0.2s;">
            <td style="padding: 10px; font-weight: 500;">${Helpers.escapeHtml(proj.name)}</td>
            <td style="padding: 10px; text-align: right;">${formatCurrency(proj.downpayment)}</td>
            <td style="padding: 10px; text-align: right;">${formatCurrency(proj.finalpayment)}</td>
            <td style="padding: 10px; text-align: right;">${formatCurrency(proj.packaging)}</td>
            <td style="padding: 10px; text-align: right;">${formatCurrency(proj.shipping)}</td>
            <td style="padding: 10px; text-align: right;">${formatCurrency(proj.trail)}</td>
            <td style="padding: 10px; text-align: right;">${formatCurrency(proj.warehouse)}</td>
            <td style="padding: 10px; text-align: right; font-weight: 700;">${formatCurrency(total)}</td>
          </tr>
        `;
      }).join('');

    const html = `
      <div style="padding: 16px;">
        <h2 style="margin-bottom: 20px; font-size: 1.2rem; font-weight: 700;">📊 Financial Overview</h2>
        
        <!-- 7 KACHELN IN EINER ZEILE (Carbon-Design) -->
        <div style="display: grid; grid-template-columns: repeat(7, 1fr); gap: 12px; margin-bottom: 30px;">
          <div style="background: #EFF6FF; border: 1px solid #BFDBFE; border-radius: 12px; padding: 14px 12px; text-align: center;">
            <div style="font-size: 0.65rem; font-weight: 600; text-transform: uppercase; color: #1E40AF; margin-bottom: 4px;">⬇️ Downpayment</div>
            <div style="font-size: 1.3rem; font-weight: 700; color: #1E40AF;">${formatCurrency(totalDownpayment)}</div>
          </div>
          <div style="background: #ECFDF5; border: 1px solid #A7F3D0; border-radius: 12px; padding: 14px 12px; text-align: center;">
            <div style="font-size: 0.65rem; font-weight: 600; text-transform: uppercase; color: #065F46; margin-bottom: 4px;">✅ Finalpayment</div>
            <div style="font-size: 1.3rem; font-weight: 700; color: #065F46;">${formatCurrency(totalFinalpayment)}</div>
          </div>
          <div style="background: #F5F3FF; border: 1px solid #C4B5FD; border-radius: 12px; padding: 14px 12px; text-align: center;">
            <div style="font-size: 0.65rem; font-weight: 600; text-transform: uppercase; color: #5B21B6; margin-bottom: 4px;">📦 Packaging</div>
            <div style="font-size: 1.3rem; font-weight: 700; color: #5B21B6;">${formatCurrency(totalPackaging)}</div>
          </div>
          <div style="background: #FFFBEB; border: 1px solid #FDE68A; border-radius: 12px; padding: 14px 12px; text-align: center;">
            <div style="font-size: 0.65rem; font-weight: 600; text-transform: uppercase; color: #92400E; margin-bottom: 4px;">🚚 Shipping Costs</div>
            <div style="font-size: 1.3rem; font-weight: 700; color: #92400E;">${formatCurrency(totalShipping)}</div>
          </div>
          <div style="background: #FEF2F2; border: 1px solid #FCA5A5; border-radius: 12px; padding: 14px 12px; text-align: center;">
            <div style="font-size: 0.65rem; font-weight: 600; text-transform: uppercase; color: #991B1B; margin-bottom: 4px;">⛰️ Trail Costs</div>
            <div style="font-size: 1.3rem; font-weight: 700; color: #991B1B;">${formatCurrency(totalTrail)}</div>
          </div>
          <div style="background: #F0F9FF; border: 1px solid #BAE6FD; border-radius: 12px; padding: 14px 12px; text-align: center;">
            <div style="font-size: 0.65rem; font-weight: 600; text-transform: uppercase; color: #0369A1; margin-bottom: 4px;">🏚️ Warehouse</div>
            <div style="font-size: 1.3rem; font-weight: 700; color: #0369A1;">${formatCurrency(totalWarehouse)}</div>
          </div>
          <div style="background: #003366; border: 1px solid #003366; border-radius: 12px; padding: 14px 12px; text-align: center;">
            <div style="font-size: 0.65rem; font-weight: 600; text-transform: uppercase; color: rgba(255,255,255,0.6); margin-bottom: 4px;">💰 GRAND TOTAL</div>
            <div style="font-size: 1.5rem; font-weight: 700; color: #ffffff;">${formatCurrency(grandTotal)}</div>
          </div>
        </div>

        <!-- PROJEKT-TABELLE -->
        <div style="margin-bottom: 30px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid var(--border); padding-bottom: 8px;">
            <h3 style="font-size: 1.1rem; font-weight: 600; margin: 0;">📋 Alle Projekte</h3>
            <span style="font-size: 0.8rem; color: var(--text-3); background: var(--surface2); padding: 2px 12px; border-radius: 30px;">${projectMap.size} Einträge</span>
          </div>
          <div style="overflow-x: auto; border-radius: 12px; border: 1px solid var(--border);">
            <table style="width: 100%; border-collapse: collapse; background: var(--surface);">
              <thead>
                <tr style="background: var(--surface2); border-bottom: 2px solid var(--border);">
                  <th style="padding: 10px 12px; text-align: left; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Projekt</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Downpayment</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Finalpayment</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Packaging</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Shipping</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Trail</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Warehouse</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Total</th>
                </tr>
              </thead>
              <tbody>
                ${projectRows || '<tr><td colspan="8" style="text-align:center;padding:20px;color:var(--text-3);">Keine Projekte mit Finanzdaten</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>

        <!-- TASK-TABELLE (Details) -->
        <div style="margin-top: 10px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; border-bottom: 1px solid var(--border); padding-bottom: 8px;">
            <h3 style="font-size: 1.1rem; font-weight: 600; margin: 0;">📋 Tasks im Detail</h3>
            <span style="font-size: 0.8rem; color: var(--text-3); background: var(--surface2); padding: 2px 12px; border-radius: 30px;">${tasks.length} Einträge</span>
          </div>
          <div style="overflow-x: auto; border-radius: 12px; border: 1px solid var(--border);">
            <table style="width: 100%; border-collapse: collapse; background: var(--surface);">
              <thead>
                <tr style="background: var(--surface2); border-bottom: 2px solid var(--border);">
                  <th style="padding: 10px 12px; text-align: left; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Task</th>
                  <th style="padding: 10px 12px; text-align: left; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Projekt</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Downpayment</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Finalpayment</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Packaging</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Shipping</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Trail</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Warehouse</th>
                  <th style="padding: 10px 12px; text-align: right; font-size: 0.7rem; text-transform: uppercase; color: var(--text-3);">Total</th>
                </tr>
              </thead>
              <tbody>
                ${taskRows}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;

    // ⭐ Klick auf Task-Zeile → Detail-Panel öffnen
    document.querySelectorAll('.financial-task-row').forEach(row => {
      row.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON') return;
        const taskId = row.dataset.taskId;
        if (taskId && typeof Render !== 'undefined' && Render.openDetailPanel) {
          Render.openDetailPanel(taskId);
        } else if (taskId && typeof DetailModal !== 'undefined' && DetailModal.open) {
          DetailModal.open(taskId);
        } else {
          console.error('Keine Modal-Funktion verfügbar für Task:', taskId);
        }
      });
      row.addEventListener('mouseenter', () => {
        row.style.backgroundColor = 'var(--surface2)';
      });
      row.addEventListener('mouseleave', () => {
        row.style.backgroundColor = 'transparent';
      });
    });

    // ⭐ Klick auf Projekt-Zeile → Detail-Panel öffnen
    document.querySelectorAll('.project-row').forEach(row => {
      row.addEventListener('click', (e) => {
        if (e.target.tagName === 'BUTTON') return;
        const projectId = row.dataset.projectId;
        if (projectId) {
          // Finde ersten Task dieses Projekts
          const task = tasks.find(t => t.projectId === projectId);
          if (task && typeof Render !== 'undefined' && Render.openDetailPanel) {
            Render.openDetailPanel(task.id);
          } else if (task && typeof DetailModal !== 'undefined' && DetailModal.open) {
            DetailModal.open(task.id);
          }
        }
      });
      row.addEventListener('mouseenter', () => {
        row.style.backgroundColor = 'var(--surface2)';
      });
      row.addEventListener('mouseleave', () => {
        row.style.backgroundColor = 'transparent';
      });
    });
  }

};

// ============================================================
// NAVIGATION: Financials aufrufen
// ============================================================
function showFinancials() {
  console.log('💰 Zeige Financials...');
  const container = document.getElementById('view-container');
  if (!container) return;
  
  // Alle anderen Ansichten ausblenden (aber nicht löschen)
  // Wir ersetzen den Inhalt von view-container
  
  // Render Financials
  if (typeof FinancialsView !== 'undefined' && FinancialsView.render) {
    FinancialsView.render();
  } else {
    container.innerHTML = '<div style="padding:20px;text-align:center;color:var(--text-3);">Financials View nicht verfügbar</div>';
  }
}

// Globale Funktion für die Navigation
window.showFinancials = showFinancials;

console.log('💰 Financials Module bereit (Carbon-Design)');