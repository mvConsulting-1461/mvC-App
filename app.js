/* app.js — main application entry point */

const App = {

  _saveTimer: null,

  init() {
    if (typeof I18n !== 'undefined') I18n.load();

    // Zuerst: prüfen, ob ein Benutzer eingeloggt ist
    this._checkAuthAndLoad();

    if (typeof DB !== 'undefined') {
      DB.init().then(async (success) => {
        if (success) {
          const data = await DB.load();
          if (data && data.projects && data.projects.length > 0) {
            AppState.projects = data.projects;
            AppState.tasks = data.tasks || [];
            AppState.teams = data.teams;
            AppState.users = data.users;
            AppState.attachments = data.attachments || [];
            AppState.workspace = data.workspace || { id: 'ws_1', name: 'mvConsulting' };
            AppState.settings = data.settings || { autoSave: true, theme: 'dark', defaultView: 'kanban', dateFormat: 'DD/MM/YYYY', timeFormat: '24h' };
          } else {
            this._loadSampleData();
          }
        } else {
          this._loadFromLocalStorage();
        }

        this.applyTheme(AppState.settings.theme || 'dark');
        this._bindEvents();
        this._renderInitialView();

        if (AppState.settings.autoSave !== false) {
          this._setupAutoSave();
        }

        window.addEventListener('beforeunload', () => {
          if (AppState.settings.autoSave !== false && typeof DB !== 'undefined') {
            DB.saveAll();
          }
        });
      }).catch(() => {
        this._loadFromLocalStorage();
        this._bindEvents();
        this._renderInitialView();
      });
    } else {
      this._loadFromLocalStorage();
      this._bindEvents();
      this._renderInitialView();
    }
  },

  async _checkAuthAndLoad() {
    try {
      if (typeof getCurrentUser !== 'undefined') {
        const user = await getCurrentUser();
        if (user) {
          console.log(`🔐 Eingeloggt als ${user.email}`);
          if (typeof Tasks !== 'undefined' && Tasks.loadAll) {
            await Tasks.loadAll();
          }
          if (typeof Projects !== 'undefined' && Projects.loadAll) {
            await Projects.loadAll();
          }
          if (typeof Render !== 'undefined') Render.refreshAll();
        } else {
          console.log('❌ Nicht eingeloggt – warte auf Login');
        }
      }
    } catch (err) {
      console.warn('Fehler beim Prüfen des Benutzers:', err);
    }
  },

  _loadSampleData() {
    if (typeof SAMPLE_DATA !== 'undefined') {
      AppState.workspace = SAMPLE_DATA.workspace || { id: 'ws_1', name: 'mvConsulting' };
      AppState.teams = SAMPLE_DATA.teams || [];
      AppState.users = SAMPLE_DATA.users || [];
      AppState.projects = SAMPLE_DATA.projects || [];
      AppState.tasks = SAMPLE_DATA.tasks || [];
      AppState.settings = SAMPLE_DATA.settings || { autoSave: true, theme: 'dark', defaultView: 'kanban' };
      AppState.attachments = [];

      AppState.tasks = AppState.tasks.map(task => ({
        ...task,
        financialData: task.financialData || {
          downpayment: { amount: '', date: null },
          finalpayment: { amount: '', date: null },
          packaging: { amount: '', date: null },
          shippingCosts: { amount: '', date: null },
          trailCosts: { amount: '', date: null },
          warehouse: { amount: '', date: null }
        }
      }));

      setTimeout(() => {
        if (typeof Render !== 'undefined') {
          Render.renderSidebar();
          Render.refreshView();
        }
        if (typeof Components !== 'undefined') {
          Components.toast('Sample-Daten geladen', 'info');
        }
      }, 100);
    }
  },

  _loadFromLocalStorage() {
    const saved = localStorage.getItem('projectflow_state');
    if (saved) {
      try {
        const state = JSON.parse(saved);
        AppState.projects = state.projects || [];
        AppState.tasks = (state.tasks || []).map(task => ({
          ...task,
          financialData: task.financialData || {
            downpayment: { amount: '', date: null },
            finalpayment: { amount: '', date: null },
            packaging: { amount: '', date: null },
            shippingCosts: { amount: '', date: null },
            trailCosts: { amount: '', date: null },
            warehouse: { amount: '', date: null }
          }
        }));
        AppState.teams = state.teams || [];
        AppState.users = state.users || [];
        AppState.workspace = state.workspace || { id: 'ws_1', name: 'mvConsulting' };
        AppState.settings = state.settings || { autoSave: true, theme: 'dark', defaultView: 'kanban' };
        AppState.attachments = state.attachments || [];

        setTimeout(() => {
          if (typeof Render !== 'undefined') {
            Render.renderSidebar();
            Render.refreshView();
          }
        }, 100);
      } catch (e) {
        console.warn('Failed to load from localStorage', e);
        this._loadSampleData();
      }
    } else {
      this._loadSampleData();
    }
  },

  _bindEvents() {
    document.querySelectorAll('.nav-item').forEach(btn => {
      btn.addEventListener('click', () => {
        const view = btn.dataset.view;
        if (view) {
          Render.switchView(view);
        }
      });
    });

    const newTaskBtn = document.getElementById('new-task-btn');
    if (newTaskBtn) {
      newTaskBtn.addEventListener('click', () => {
        if (typeof Components !== 'undefined' && Components.taskForm) {
          Components.taskForm(null);
        }
      });
    }

    const newProjectBtn = document.getElementById('new-project-btn');
    if (newProjectBtn) {
      newProjectBtn.addEventListener('click', () => {
        if (typeof Components !== 'undefined' && Components.projectForm) {
          Components.projectForm(null);
        }
      });
    }

    const newMemberBtn = document.getElementById('new-member-btn');
    if (newMemberBtn) {
      newMemberBtn.addEventListener('click', () => {
        if (typeof Components !== 'undefined' && Components.memberForm) {
          Components.memberForm(null);
        }
      });
    }

    const settingsBtn = document.getElementById('settings-btn');
    if (settingsBtn) {
      settingsBtn.addEventListener('click', () => {
        if (typeof Components !== 'undefined' && Components.settingsModal) {
          Components.settingsModal();
        }
      });
    }

    const reportBtn = document.getElementById('report-btn');
    if (reportBtn) {
      reportBtn.addEventListener('click', () => {
        if (typeof Components !== 'undefined' && Components.reportModal) {
          Components.reportModal();
        }
      });
    }

    const importBtn = document.getElementById('import-btn');
    if (importBtn) {
      importBtn.addEventListener('click', () => {
        document.getElementById('file-import').click();
      });
    }

    const exportBtn = document.getElementById('export-btn');
    if (exportBtn) {
      exportBtn.addEventListener('click', () => {
        if (typeof DB !== 'undefined' && DB.exportJSON) {
          DB.exportJSON();
        }
      });
    }

    const themeBtn = document.getElementById('theme-toggle-btn');
    if (themeBtn) {
      themeBtn.addEventListener('click', () => {
        const newTheme = AppState.settings.theme === 'dark' ? 'light' : 'dark';
        this.setSetting('theme', newTheme);
      });
    }

    // ⭐ KORRIGIERT: fileImport ohne await-Problem
    const fileImport = document.getElementById('file-import');
    if (fileImport) {
      fileImport.addEventListener('change', (e) => {
        if (e.target.files.length) {
          if (typeof DB !== 'undefined' && DB.importJSON) {
            DB.importJSON(e.target.files[0])
              .then(() => {
                Components.toast('✅ Import erfolgreich', 'success');
              })
              .catch(err => {
                Components.toast('❌ Import fehlgeschlagen', 'error');
                console.error(err);
              });
          }
          e.target.value = '';
        }
      });
    }

    const searchInput = document.getElementById('search-input');
    if (searchInput) {
      let debounceTimer;
      searchInput.addEventListener('input', (e) => {
        clearTimeout(debounceTimer);
        debounceTimer = setTimeout(() => {
          if (typeof Filters !== 'undefined') {
            Filters.setSearch(e.target.value);
            if (typeof Render !== 'undefined') Render.refreshView();
          }
        }, CONFIG.SEARCH_DELAY);
      });

      const searchClear = document.getElementById('search-clear');
      if (searchClear) {
        searchClear.addEventListener('click', () => {
          searchInput.value = '';
          if (typeof Filters !== 'undefined') Filters.setSearch('');
          if (typeof Render !== 'undefined') Render.refreshView();
          searchClear.classList.add('hidden');
        });
        searchInput.addEventListener('input', () => {
          if (searchClear) {
            if (searchInput.value) {
              searchClear.classList.remove('hidden');
            } else {
              searchClear.classList.add('hidden');
            }
          }
        });
      }
    }

    const closeDetailBtn = document.getElementById('close-detail-btn');
    if (closeDetailBtn) {
      closeDetailBtn.addEventListener('click', () => {
        if (typeof Render !== 'undefined') Render.closeDetailPanel();
      });
    }

    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('sidebar');
    if (mobileMenuBtn && sidebar) {
      mobileMenuBtn.addEventListener('click', () => {
        sidebar.classList.toggle('open');
      });
    }

    const sidebarToggle = document.getElementById('sidebar-toggle');
    const app = document.getElementById('app');
    if (sidebarToggle && app) {
      sidebarToggle.addEventListener('click', () => {
        app.classList.toggle('sidebar-collapsed');
      });
    }

    const logoutBtn = document.getElementById('logout-btn');
    if (logoutBtn) {
      logoutBtn.addEventListener('click', () => {
        if (typeof handleLogout !== 'undefined') {
          handleLogout();
        } else {
          Components.toast('❌ Logout nicht verfügbar', 'error');
        }
      });
    }

    document.addEventListener('keydown', (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        const searchInput = document.getElementById('search-input');
        if (searchInput) searchInput.focus();
      }
      if (e.key === 'Escape') {
        const modal = document.getElementById('modal-overlay');
        if (modal && !modal.classList.contains('hidden')) {
          if (typeof Components !== 'undefined') Components.closeModal();
        } else {
          const detailPanel = document.getElementById('detail-panel');
          if (detailPanel && !detailPanel.classList.contains('hidden')) {
            if (typeof Render !== 'undefined') Render.closeDetailPanel();
          }
        }
      }
    });
  },

  _renderInitialView() {
    const defaultView = AppState.settings.defaultView || 'kanban';
    AppState.ui.currentView = defaultView;
    if (typeof Render !== 'undefined') {
      Render.refreshAll();
    }

    document.querySelectorAll('.nav-item').forEach(btn => {
      if (btn.dataset.view === defaultView) {
        btn.classList.add('active');
      } else {
        btn.classList.remove('active');
      }
    });
  },

  _setupAutoSave() {
    // Kein weiterer Code nötig - wir nutzen scheduleSave direkt
  },

  scheduleSave() {
    if (AppState.settings.autoSave === false) return;

    clearTimeout(this._saveTimer);
    this._saveTimer = setTimeout(() => {
      this._saveToDB();
    }, CONFIG.AUTOSAVE_DELAY || 1000);
  },

  async _saveToDB() {
    if (typeof DB !== 'undefined' && DB.saveAll) {
      await DB.saveAll();
      const indicator = document.getElementById('save-indicator');
      if (indicator) {
        indicator.classList.remove('hidden');
        setTimeout(() => {
          indicator.classList.add('hidden');
        }, 1500);
      }
      console.log('💾 Autosave: Daten gespeichert');
    }
  },

  async saveNow() {
    if (typeof DB !== 'undefined' && DB.saveAll) {
      await DB.saveAll();
    }
  },

  setSetting(key, value) {
    AppState.settings[key] = value;
    this.scheduleSave();

    if (key === 'theme') {
      this.applyTheme(value);
    }
  },

  applyTheme(theme) {
    const isDark = theme === 'dark';
    document.body.classList.toggle('dark-theme', isDark);
    document.body.classList.toggle('light-theme', !isDark);
    document.documentElement.setAttribute('data-theme', theme);

    const themeText = document.getElementById('theme-toggle-text');
    if (themeText) {
      themeText.textContent = isDark ? '☀️ Light Mode' : '🌙 Dark Mode';
    }
  },

  setCurrentProject(projectId) {
    if (!projectId) return;

    if (typeof Filters !== 'undefined') {
      Filters.set('projectId', projectId);
    }

    if (typeof Render !== 'undefined' && Render.renderFilterBar) {
      Render.renderFilterBar();
    }

    const filterProject = document.getElementById('filter-project');
    if (filterProject) {
      filterProject.value = projectId;
    }

    if (typeof Render !== 'undefined' && Render.refreshView) {
      Render.refreshView();
    }

    if (typeof Components !== 'undefined' && Components.toast) {
      const project = AppState.projects.find(p => p.id === projectId);
      const projectName = project ? project.name : 'Project';
      Components.toast(`${projectName} gefiltert`, 'info');
    }
  }

};

// ⭐ AppState Definition
const AppState = {
  projects: [],
  tasks: [],
  teams: [],
  users: [],
  attachments: [],
  workspace: { id: 'ws_1', name: 'mvConsulting' },
  settings: { autoSave: true, theme: 'dark', defaultView: 'kanban', dateFormat: 'DD/MM/YYYY', timeFormat: '24h', language: 'en' },
  ui: { currentView: 'kanban', currentProjectId: null }
};

// ⭐ GLOBAL scheduleSave Funktion für Tasks.js
window.scheduleAppSave = () => {
  if (typeof App !== 'undefined' && App.scheduleSave) {
    App.scheduleSave();
  }
};

document.addEventListener('DOMContentLoaded', () => {
  App.init();
});