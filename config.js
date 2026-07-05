/* config.js — app-wide constants, status/priority maps, sample seed data */

const CONFIG = {
  DB_NAME: 'ProjectFlowDB',
  DB_VERSION: 2,
  AUTOSAVE_DELAY: 1000,
  SEARCH_DELAY: 300,

  STATUSES: {
    todo:        { label: 'INQUIRY',       color: '#6B7280', bg: '#F3F4F6' },
    in_progress: { label: 'PRODUCTION',    color: '#3B82F6', bg: '#EFF6FF' },
    review:      { label: 'REVIEW',        color: '#F59E0B', bg: '#FFFBEB' },
    done:        { label: 'SHIPMENT',      color: '#10B981', bg: '#ECFDF5' },
    blocked:     { label: 'DONE',          color: '#EF4444', bg: '#FEF2F2' }
  },

  PRIORITIES: {
    critical: { label: 'Critical', color: '#DC2626', bg: '#FEE2E2' },
    high:     { label: 'High',     color: '#EA580C', bg: '#FFF7ED' },
    medium:   { label: 'Medium',   color: '#D97706', bg: '#FFFBEB' },
    low:      { label: 'Low',      color: '#65A30D', bg: '#F7FEE7' }
  },

  PROJECT_COLORS: [
    '#FF6B6B','#4ECDC4','#45B7D1','#96CEB4','#FFEAA7',
    '#DDA0DD','#98D8C8','#F7DC6F','#BB8FCE','#82E0AA'
  ],

  KANBAN_COLUMNS: ['todo','in_progress','review','done','blocked'],

  VIEWS: {
    kanban:      'Kanban Board',
    gantt:       'Gantt Chart',
    calendar:    'Calendar',
    timeline:    'Timeline',
    eisenhower:  'Priority Matrix',
    dashboard:   'Dashboard'
  }
};

/* ── Sample seed data loaded on first launch ─────────────── */
const SAMPLE_DATA = {
  version: '1.0',
  workspace: {
    id: 'ws_1',
    name: 'mvConsulting',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  teams: [],
  users: [],
  projects: [
    {
      id: 'proj_1',
      name: 'mvConsulting',
      description: 'Hauptprojekt - mvConsulting',
      teamId: null,
      status: 'in_progress',
      startDate: '2026-01-01',
      endDate: '2026-12-31',
      owner: null,
      priority: 'high',
      color: '#4A90E2',
      createdAt: '2026-01-01T00:00:00Z',
      updatedAt: '2026-01-01T00:00:00Z'
    },
    {
      id: 'proj_2',
      name: 'CocoSoul Spain',
      description: 'CocoSoul Spain Projekt',
      teamId: null,
      status: 'todo',
      startDate: '2026-06-01',
      endDate: '2026-12-31',
      owner: null,
      priority: 'medium',
      color: '#E67E22',
      createdAt: '2026-06-01T00:00:00Z',
      updatedAt: '2026-06-01T00:00:00Z'
    }
  ],
  tasks: [
    {
      id: 'task_1',
      projectId: 'proj_1',
      title: 'Johns Cube - Nr. 8 - C-27 (Hamburg)',
      description: 'C-27 - 1 kg - 20.000 kg | Destination: Hamburg',
      status: 'in_progress',
      priority: 'high',
      assignedTo: [],
      startDate: '2026-06-03',
      dueDate: '2026-06-24',
      estimatedHours: 16,
      completionPercentage: 40,
      labels: ['shipping','container'],
      subtasks: [
        { id: 'st_1', title: '1. Angebot an Kunde', completed: true, completedDate: '2026-06-02' },
        { id: 'st_2', title: '2. Rechnung an Kunde', completed: true, completedDate: '2026-06-04' },
        { id: 'st_3', title: '3. Bestellung + Zahlung Kohle', completed: true, completedDate: '2026-06-08' },
        { id: 'st_4', title: '4. Bestellung + Zahlung Verpackung', completed: true, completedDate: '2026-06-10' },
        { id: 'st_5', title: '5. Start Produktion + QC Reports', completed: false, completedDate: null },
        { id: 'st_6', title: '6. Buchung Container', completed: false, completedDate: null },
        { id: 'st_7', title: '7. Ladung Container', completed: false, completedDate: null },
        { id: 'st_8', title: '8. Dokumente Verschiffung an Kunde', completed: false, completedDate: null },
        { id: 'st_9', title: '9. Nachlauf', completed: false, completedDate: null },
        { id: 'st_10', title: '10. Ankunft bei Kunde', completed: false, completedDate: null }
      ],
      comments: [],
      attachments: [],
      createdAt: '2026-06-01T00:00:00Z',
      createdBy: null,
      updatedAt: '2026-06-10T00:00:00Z',
      updatedBy: null
    },
    {
      id: 'task_2',
      projectId: 'proj_2',
      title: 'CocoSoul Produktion Starten',
      description: 'Erste Produktionscharge CocoSoul',
      status: 'todo',
      priority: 'medium',
      assignedTo: [],
      startDate: '2026-06-15',
      dueDate: '2026-07-15',
      estimatedHours: 40,
      completionPercentage: 0,
      labels: ['production'],
      subtasks: [],
      comments: [],
      attachments: [],
      createdAt: '2026-06-10T00:00:00Z',
      createdBy: null,
      updatedAt: '2026-06-10T00:00:00Z',
      updatedBy: null
    }
  ],
  settings: {
    autoSave: true,
    theme: 'dark',
    defaultView: 'kanban',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h'
  }
};