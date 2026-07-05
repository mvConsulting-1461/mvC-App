/* modules/projects.js — project CRUD mit Supabase (Cloud only) */

const Projects = {

  // ──────────────────────────────────────────────────────────
  // ALLE PROJEKTE AUS SUPABASE LADEN
  // ──────────────────────────────────────────────────────────
  async loadAll() {
    const user = await getCurrentUser();
    if (!user) {
      console.warn('❌ Nicht eingeloggt – keine Projekte geladen');
      return [];
    }
    
    try {
      const { data, error } = await window._supabase
        .from('projects')
        .select('*')
        .eq('user_id', user.id);
      
      if (error) throw error;
      
      AppState.projects = data || [];
      console.log(`📥 ${AppState.projects.length} Projekte aus Supabase geladen`);
      return AppState.projects;
    } catch (err) {
      console.error('Fehler beim Laden aus Supabase:', err);
      return [];
    }
  },

  // ──────────────────────────────────────────────────────────
  // PROJEKT ERSTELLEN (in Supabase)
  // ──────────────────────────────────────────────────────────
  async create(data) {
    const user = await getCurrentUser();
    if (!user) {
      console.error('❌ Nicht eingeloggt – Projekt kann nicht erstellt werden');
      return null;
    }

    const supabaseData = {
      id: data.id || generateId('proj'),
      name: data.name || 'New Project',
      description: data.description || '',
      color: data.color || '#4A90E2',
      user_id: user.id
    };

    try {
      const { data: result, error } = await window._supabase
        .from('projects')
        .insert(supabaseData)
        .select();
      
      if (error) throw error;
      
      if (result && result.length > 0) {
        const newProject = result[0];
        AppState.projects.push(newProject);
        return newProject;
      }
      return null;
    } catch (err) {
      console.error('Fehler beim Erstellen in Supabase:', err);
      return null;
    }
  },

  // ──────────────────────────────────────────────────────────
  // PROJEKT AKTUALISIEREN (in Supabase)
  // ──────────────────────────────────────────────────────────
  async update(id, updates) {
    const idx = AppState.projects.findIndex(p => p.id === id);
    if (idx === -1) return null;

    const supabaseData = {
      name: updates.name,
      description: updates.description || '',
      color: updates.color || '#4A90E2'
    };

    try {
      const { data: result, error } = await window._supabase
        .from('projects')
        .update(supabaseData)
        .eq('id', id)
        .select();
      
      if (error) throw error;
      
      if (result && result.length > 0) {
        AppState.projects[idx] = result[0];
        return result[0];
      }
      return null;
    } catch (err) {
      console.error('Fehler beim Aktualisieren in Supabase:', err);
      return null;
    }
  },

  // ──────────────────────────────────────────────────────────
  // PROJEKT LÖSCHEN (in Supabase)
  // ──────────────────────────────────────────────────────────
  async delete(id) {
    try {
      const { error } = await window._supabase
        .from('projects')
        .delete()
        .eq('id', id);
      
      if (error) throw error;
      
      AppState.projects = AppState.projects.filter(p => p.id !== id);
      return true;
    } catch (err) {
      console.error('Fehler beim Löschen in Supabase:', err);
      return false;
    }
  },

  // ──────────────────────────────────────────────────────────
  // BESTEHENDE METHODEN (kompatibel mit alter API)
  // ──────────────────────────────────────────────────────────
  getById(id) {
    return AppState.projects.find(p => p.id === id) || null;
  },

  getAll() {
    return AppState.projects || [];
  }
};