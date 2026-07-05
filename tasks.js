/* modules/tasks.js — task CRUD mit Supabase (Cloud only) */

const Tasks = {

  // ──────────────────────────────────────────────────────────
  // HILFSFUNKTION: Leere Datumsfelder in null umwandeln
  // ──────────────────────────────────────────────────────────
  _cleanDate(value) {
    if (value === '' || value === undefined || value === null) return null;
    return value;
  },

  // ──────────────────────────────────────────────────────────
  // ALLE TASKS AUS SUPABASE LADEN (OHNE USER-FILTER)
  // ──────────────────────────────────────────────────────────
  async loadAll() {
    try {
      // ⭐ ALLE Tasks laden (ohne User-Filter)
      const { data, error } = await window._supabase
        .from('tasks')
        .select('*');
      
      if (error) throw error;
      
      AppState.tasks = data.map(this._mapFromSupabase);
      console.log(`📥 ${AppState.tasks.length} Tasks aus Supabase geladen`);
      return AppState.tasks;
    } catch (err) {
      console.error('Fehler beim Laden aus Supabase:', err);
      return [];
    }
  },

  // ──────────────────────────────────────────────────────────
  // TASK ERSTELLEN (in Supabase)
  // ──────────────────────────────────────────────────────────
  async create(data) {
    const user = await getCurrentUser();
    const supabaseData = {
      project_id: data.projectId || null,
      title: data.title || 'New Task',
      description: data.description || '',
      status: data.status || 'todo',
      priority: data.priority || 'medium',
      assigned_to: data.assignedTo || [],
      start_date: this._cleanDate(data.startDate),
      due_date: this._cleanDate(data.dueDate),
      estimated_hours: data.estimatedHours || null,
      completion_percentage: data.completionPercentage || 0,
      labels: data.labels || [],
      subtasks: data.subtasks || [],
      comments: data.comments || [],
      destination: data.destination || '',
      etd: this._cleanDate(data.etd),
      eta: this._cleanDate(data.eta),
      bl_number: data.blNumber || '',
      container_nr: data.containerNr || '',
      seal_nr: data.sealNr || '',
      weight: data.weight || '',
      status_select: data.statusSelect || 'in_progress',
      financial_data: data.financialData || {},
      attachments: data.attachments || [],
      custom_shipping_fields: data.customShippingFields || [],
      shipping_status: data.shippingStatus || 'inquiry',
      cost_info: data.costInfo || '',
      booking_ref: data.bookingRef || '',
      user_id: user?.id || null
    };

    try {
      const { data: result, error } = await window._supabase
        .from('tasks')
        .insert(supabaseData)
        .select();
      
      if (error) throw error;
      
      if (result && result.length > 0) {
        const newTask = this._mapFromSupabase(result[0]);
        AppState.tasks.push(newTask);
        
        if (typeof Render !== 'undefined') Render.refreshView();
        
        return newTask;
      }
      return null;
    } catch (err) {
      console.error('Fehler beim Erstellen in Supabase:', err);
      return null;
    }
  },

  // ... (restliche Methoden bleiben gleich)

  // ──────────────────────────────────────────────────────────
  // HILFSFUNKTIONEN (Mapping)
  // ──────────────────────────────────────────────────────────
  _mapFromSupabase(s) {
    return {
      id: s.id,
      projectId: s.project_id,
      title: s.title,
      description: s.description,
      status: s.status,
      priority: s.priority,
      assignedTo: s.assigned_to || [],
      startDate: s.start_date,
      dueDate: s.due_date,
      estimatedHours: s.estimated_hours,
      completionPercentage: s.completion_percentage || 0,
      labels: s.labels || [],
      subtasks: s.subtasks || [],
      comments: s.comments || [],
      destination: s.destination || '',
      etd: s.etd,
      eta: s.eta,
      blNumber: s.bl_number || '',
      containerNr: s.container_nr || '',
      sealNr: s.seal_nr || '',
      weight: s.weight || '',
      statusSelect: s.status_select || 'in_progress',
      financialData: s.financial_data || {},
      attachments: s.attachments || [],
      customShippingFields: s.custom_shipping_fields || [],
      commentsText: s.commentsText || '',
      createdAt: s.created_at,
      updatedAt: s.updated_at,
      shippingStatus: s.shipping_status || 'inquiry',
      costInfo: s.cost_info || '',
      bookingRef: s.booking_ref || ''
    };
  },

  // ──────────────────────────────────────────────────────────
  // BESTEHENDE METHODEN
  // ──────────────────────────────────────────────────────────
  getById(id) {
    return AppState.tasks.find(t => t.id === id) || null;
  },

  getAll() {
    return AppState.tasks || [];
  },

  getByProject(projectId) {
    return AppState.tasks.filter(t => t.projectId === projectId);
  },

  getByStatus(status) {
    return AppState.tasks.filter(t => t.status === status);
  },

  // ... (restliche Methoden bleiben gleich)
};