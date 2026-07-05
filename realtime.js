/* js/realtime.js — Supabase Realtime Subscription */

let realtimeChannel = null;

async function subscribeToChanges() {
  const user = await getCurrentUser();
  if (!user) return;

  // 1. Bestehenden Channel schließen (wenn vorhanden)
  if (realtimeChannel) {
    realtimeChannel.unsubscribe();
    realtimeChannel = null;
  }

  // 2. Neuen Channel öffnen
  realtimeChannel = window._supabase
    .channel('table-changes')
    .on(
      'postgres_changes',
      {
        event: '*', // INSERT, UPDATE, DELETE
        schema: 'public',
        table: 'tasks'
      },
      (payload) => handleRealtimeEvent('tasks', payload)
    )
    .on(
      'postgres_changes',
      {
        event: '*',
        schema: 'public',
        table: 'projects'
      },
      (payload) => handleRealtimeEvent('projects', payload)
    )
    .subscribe((status, err) => {
      if (status === 'SUBSCRIBED') {
        console.log('📡 Echtzeit-Verbindung hergestellt');
      }
      if (err) {
        console.error('❌ Realtime-Fehler:', err);
      }
    });
}

function handleRealtimeEvent(table, payload) {
  console.log(`📨 Realtime-Event auf ${table}:`, payload.eventType, payload.new || payload.old);

  switch (payload.eventType) {
    case 'INSERT':
      // Neue Task/Projekt hinzufügen
      if (table === 'tasks') {
        const newTask = Tasks._mapFromSupabase(payload.new);
        // Verhindern, dass eigene Änderungen doppelt eingefügt werden
        if (!AppState.tasks.find(t => t.id === newTask.id)) {
          AppState.tasks.push(newTask);
        }
      } else if (table === 'projects') {
        if (!AppState.projects.find(p => p.id === payload.new.id)) {
          AppState.projects.push(payload.new);
        }
      }
      break;

    case 'UPDATE':
      // Task/Projekt aktualisieren
      if (table === 'tasks') {
        const updated = Tasks._mapFromSupabase(payload.new);
        const idx = AppState.tasks.findIndex(t => t.id === updated.id);
        if (idx !== -1) {
          AppState.tasks[idx] = updated;
        }
      } else if (table === 'projects') {
        const idx = AppState.projects.findIndex(p => p.id === payload.new.id);
        if (idx !== -1) {
          AppState.projects[idx] = payload.new;
        }
      }
      break;

    case 'DELETE':
      // Task/Projekt entfernen
      if (table === 'tasks') {
        AppState.tasks = AppState.tasks.filter(t => t.id !== payload.old.id);
      } else if (table === 'projects') {
        AppState.projects = AppState.projects.filter(p => p.id !== payload.old.id);
      }
      break;
  }

  // Ansicht aktualisieren (nur wenn eine Task oder Projekt geändert wurde)
  if (table === 'tasks' || table === 'projects') {
    if (typeof Render !== 'undefined') {
      Render.refreshView();
      Render.renderSidebar();
    }
  }
}

// Realtime bei Login starten und bei Logout beenden
document.addEventListener('DOMContentLoaded', () => {
  // Wenn der Benutzer eingeloggt ist, Realtime starten
  getCurrentUser().then(user => {
    if (user) subscribeToChanges();
  });

  // Bei Logout: Realtime beenden
  const observer = setInterval(() => {
    if (typeof AppState !== 'undefined' && !AppState.currentUser) {
      if (realtimeChannel) {
        realtimeChannel.unsubscribe();
        realtimeChannel = null;
        console.log('📡 Realtime getrennt');
      }
      clearInterval(observer);
    }
  }, 1000);
});

// Global machen
window.subscribeToChanges = subscribeToChanges;