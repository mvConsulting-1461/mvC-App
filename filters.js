/* modules/filters.js — global filtering logic */

const Filters = {
  _filters: {
    projectId: null,
    status: null,
    priority: null,
    assignedTo: null,
    search: ''
  },
  
  set(key, value) {
    this._filters[key] = value;
    if (typeof App !== 'undefined' && App.scheduleSave) App.scheduleSave();
  },
  
  get(key) {
    return this._filters[key];
  },
  
  getAll() {
    return { ...this._filters };
  },
  
  setSearch(value) {
    this._filters.search = value || '';
  },
  
  reset() {
    this._filters = {
      projectId: null,
      status: null,
      priority: null,
      assignedTo: null,
      search: ''
    };
  },
  
  applyToTasks(tasks) {
    if (!tasks || !Array.isArray(tasks)) return [];
    
    let filtered = [...tasks];
    
    if (this._filters.projectId) {
      filtered = filtered.filter(t => t.projectId === this._filters.projectId);
    }
    
    if (this._filters.status) {
      filtered = filtered.filter(t => t.status === this._filters.status);
    }
    
    if (this._filters.priority) {
      filtered = filtered.filter(t => t.priority === this._filters.priority);
    }
    
    if (this._filters.assignedTo) {
      filtered = filtered.filter(t => t.assignedTo && t.assignedTo.includes(this._filters.assignedTo));
    }
    
    if (this._filters.search) {
      const searchLower = this._filters.search.toLowerCase();
      filtered = filtered.filter(t => 
        (t.title && t.title.toLowerCase().includes(searchLower)) ||
        (t.description && t.description.toLowerCase().includes(searchLower))
      );
    }
    
    return filtered;
  }
};

// Export für globale Nutzung
if (typeof window !== 'undefined') {
  window.Filters = Filters;
}