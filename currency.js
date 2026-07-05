/* modules/currency.js — Währungshilfsfunktionen für Financials */

const Currency = {

  // Formatiert einen numerischen Wert für die Anzeige
  format(value, showEuro = true) {
    if (value === undefined || value === null || value === '') return '';
    const num = typeof value === 'number' ? value : parseFloat(value);
    if (isNaN(num)) return '';
    const formatted = new Intl.NumberFormat('de-DE', { 
      minimumFractionDigits: 2, 
      maximumFractionDigits: 2 
    }).format(num);
    return showEuro ? `${formatted} €` : formatted;
  },

  // Parst einen Währungsstring zurück in eine Zahl
  parse(value) {
    if (value === undefined || value === null || value === '') return 0;
    if (typeof value === 'number') return value;
    
    // Entferne "€" und Leerzeichen
    let clean = String(value).replace(/[€\s]/g, '');
    // Entferne Punkte (Tausender) und ersetze Komma durch Punkt
    clean = clean.replace(/\./g, '').replace(',', '.');
    const num = parseFloat(clean);
    return isNaN(num) ? 0 : num;
  },

  // Berechnet die Summe eines Financial-Feldes über alle Tasks eines Projekts
  sumByProject(projectId, fieldPath) {
    const tasks = AppState.tasks.filter(t => t.projectId === projectId);
    let total = 0;
    
    for (const task of tasks) {
      const value = this._getNestedValue(task, fieldPath);
      total += this.parse(value);
    }
    return total;
  },

  // Berechnet die Summe eines Financial-Feldes über alle Tasks
  sumAll(fieldPath) {
    let total = 0;
    for (const task of AppState.tasks) {
      const value = this._getNestedValue(task, fieldPath);
      total += this.parse(value);
    }
    return total;
  },

  // Hilfsfunktion für verschachtelte Werte
  _getNestedValue(obj, path) {
    const parts = path.split('.');
    let current = obj;
    for (const part of parts) {
      if (current === undefined || current === null) return '';
      current = current[part];
    }
    return current || '';
  },

  // Gibt alle Financials eines Tasks als übersichtliches Objekt zurück
  getTaskFinancials(task) {
    const fd = task.financialData || {};
    return {
      downpayment: fd.downpayment?.amount || 0,
      downpaymentDate: fd.downpayment?.date || null,
      finalpayment: fd.finalpayment?.amount || 0,
      finalpaymentDate: fd.finalpayment?.date || null,
      packaging: fd.packaging?.amount || 0,
      packagingDate: fd.packaging?.date || null,
      shippingCosts: fd.shippingCosts?.amount || 0,
      shippingCostsDate: fd.shippingCosts?.date || null,
      trailCosts: fd.trailCosts?.amount || 0,
      trailCostsDate: fd.trailCosts?.date || null,
      warehouse: fd.warehouse?.amount || 0,
      warehouseDate: fd.warehouse?.date || null,
      total: (fd.downpayment?.amount || 0) +
             (fd.finalpayment?.amount || 0) +
             (fd.packaging?.amount || 0) +
             (fd.shippingCosts?.amount || 0) +
             (fd.trailCosts?.amount || 0) +
             (fd.warehouse?.amount || 0)
    };
  }

};

// Export für globale Nutzung
if (typeof window !== 'undefined') {
  window.Currency = Currency;
}