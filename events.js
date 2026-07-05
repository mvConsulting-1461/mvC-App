/* ui/events.js — custom event handlers */

// ── Project filter ──────────────────────────────────────
const Events = {

  filterByProject(projectId) {
    if (!projectId) return;
    if (typeof Filters !== 'undefined') {
      Filters.set('projectId', projectId);
    }
    if (typeof Render !== 'undefined') {
      Render.refreshView();
      Render.renderFilterBar();
    }
    const project = AppState.projects.find(p => p.id === projectId);
    if (project && typeof Components !== 'undefined') {
      Components.toast(`🔍 Gefiltert: ${project.name}`, 'info');
    }
  },

  clearFilters() {
    if (typeof Filters !== 'undefined') Filters.reset();
    const searchInput = document.getElementById('search-input');
    if (searchInput) searchInput.value = '';
    if (typeof Render !== 'undefined') {
      Render.refreshView();
      Render.renderFilterBar();
    }
    if (typeof Components !== 'undefined') {
      Components.toast('🧹 Filter zurückgesetzt', 'info');
    }
  },

  // ── Burger-Menü für mobile Sidebar ──────────────────
  toggleMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
      sidebar.classList.toggle('mobile-open');
    }
  },

  closeMobileSidebar() {
    const sidebar = document.getElementById('sidebar');
    if (sidebar) {
      sidebar.classList.remove('mobile-open');
    }
  },

  // ── Mobile Menü-Button initialisieren ──────────────
  initMobileMenu() {
    const menuBtn = document.getElementById('mobile-menu-btn');
    const sidebar = document.getElementById('sidebar');

    if (menuBtn && sidebar) {
      // Klick auf Burger-Menü öffnet/schließt Sidebar
      menuBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        this.toggleMobileSidebar();
      });

      // Klick außerhalb der Sidebar schließt sie
      document.addEventListener('click', (e) => {
        if (sidebar.classList.contains('mobile-open')) {
          const isClickInsideSidebar = sidebar.contains(e.target);
          const isClickOnMenuBtn = menuBtn.contains(e.target);
          if (!isClickInsideSidebar && !isClickOnMenuBtn) {
            this.closeMobileSidebar();
          }
        }
      });

      // Optional: Schließen mit ESC-Taste
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && sidebar.classList.contains('mobile-open')) {
          this.closeMobileSidebar();
        }
      });
    }
  }

};

// Globale Funktionen für onclick-Attribute
window.filterByProject = (id) => Events.filterByProject(id);
window.clearFilters = () => Events.clearFilters();
window.toggleMobileSidebar = () => Events.toggleMobileSidebar();

// ── Automatisch initialisieren ──────────────────────────
document.addEventListener('DOMContentLoaded', () => {
  Events.initMobileMenu();
});