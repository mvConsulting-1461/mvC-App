/* views/admin.js — Admin Panel (Benutzerverwaltung + Portfolio-Zuweisung) */

const AdminView = {

  render() {
    const container = document.getElementById('view-container');
    if (!container) return;

    if (AppState.currentUserRole !== 'admin') {
      container.innerHTML = `
        <div style="padding: 40px; text-align: center; color: var(--text-3);">
          <div style="font-size: 3rem; margin-bottom: 16px;">⛔</div>
          <h2>Kein Zugriff</h2>
          <p>Nur Administratoren haben Zugriff auf dieses Panel.</p>
        </div>
      `;
      return;
    }

    this._loadAllData().then(({ users, projects, tasks }) => {
      AppState.users = users;
      AppState.projects = projects;
      AppState.tasks = tasks || [];
      this._renderAdminPanel(users, projects, tasks || []);
    });
  },

  async _loadAllData() {
    try {
      const [usersResult, projectsResult, tasksResult] = await Promise.all([
        window._supabase.from('profiles').select('*'),
        window._supabase.from('projects').select('*'),
        window._supabase.from('tasks').select('*')
      ]);

      if (usersResult.error) throw usersResult.error;
      if (projectsResult.error) throw projectsResult.error;
      if (tasksResult.error) throw tasksResult.error;

      return {
        users: usersResult.data || [],
        projects: projectsResult.data || [],
        tasks: tasksResult.data || []
      };
    } catch (err) {
      console.error('Fehler beim Laden der Daten:', err);
      Components.toast('❌ Fehler beim Laden der Daten', 'error');
      return { users: [], projects: [], tasks: [] };
    }
  },

  _renderAdminPanel(users, projects, tasks) {
    const container = document.getElementById('view-container');
    if (!container) return;

    const sortedUsers = [...users].sort((a, b) => {
      if (a.role === 'admin' && b.role !== 'admin') return -1;
      if (b.role === 'admin' && a.role !== 'admin') return 1;
      return (a.name || '').localeCompare(b.name || '');
    });

    const stats = {
      total: users.length,
      admin: users.filter(u => u.role === 'admin').length,
      team: users.filter(u => u.role === 'team').length,
      kunde: users.filter(u => u.role === 'kunde').length
    };

    // ──────────────────────────────────────────────────────────
    // NEU: User-Erstellungs-Formular
    // ──────────────────────────────────────────────────────────
    const createUserHtml = `
      <div style="background: var(--surface2); border-radius: 12px; padding: 20px; border: 1px solid var(--border); margin-bottom: 24px;">
        <h3 style="margin-bottom: 16px; font-size: 1rem; font-weight: 600;">➕ Neuen Benutzer anlegen</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr 1fr auto; gap: 12px; align-items: end;">
          <div>
            <div style="font-size: 0.7rem; font-weight: 600; color: var(--text-3); margin-bottom: 4px;">Name</div>
            <input type="text" id="admin-new-user-name" placeholder="Name" style="width: 100%; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text);">
          </div>
          <div>
            <div style="font-size: 0.7rem; font-weight: 600; color: var(--text-3); margin-bottom: 4px;">E-Mail</div>
            <input type="email" id="admin-new-user-email" placeholder="E-Mail" style="width: 100%; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text);">
          </div>
          <div>
            <div style="font-size: 0.7rem; font-weight: 600; color: var(--text-3); margin-bottom: 4px;">Rolle</div>
            <select id="admin-new-user-role" style="width: 100%; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text);">
              <option value="team">Team</option>
              <option value="kunde">Kunde</option>
              <option value="admin">Admin</option>
            </select>
          </div>
          <div>
            <button id="admin-create-user-btn" class="btn btn-primary" style="width: 100%;">➕ Anlegen</button>
          </div>
        </div>
        <div style="margin-top: 12px; display: flex; gap: 12px; align-items: center; flex-wrap: wrap;">
          <div style="font-size: 0.7rem; color: var(--text-3);">🔑 Standard-Passwort: <code style="background: var(--surface); padding: 2px 8px; border-radius: 4px;">Welcome2026!</code></div>
          <div style="font-size: 0.7rem; color: var(--text-3);">📧 User erhält Einladungs-Link per E-Mail</div>
        </div>
        <div id="admin-create-user-result" style="margin-top: 12px; display: none;"></div>
      </div>
    `;

    // ──────────────────────────────────────────────────────────
    // NEU: Task-Zuweisung
    // ──────────────────────────────────────────────────────────
    const taskAssignmentHtml = `
      <div style="background: var(--surface2); border-radius: 12px; padding: 20px; border: 1px solid var(--border); margin-bottom: 24px;">
        <h3 style="margin-bottom: 16px; font-size: 1rem; font-weight: 600;">📋 Task-Zuweisung</h3>
        <div style="display: grid; grid-template-columns: 1fr 1fr auto; gap: 12px; align-items: end;">
          <div>
            <div style="font-size: 0.7rem; font-weight: 600; color: var(--text-3); margin-bottom: 4px;">Task</div>
            <select id="admin-task-select" style="width: 100%; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text);">
              <option value="">-- Task auswählen --</option>
              ${(tasks || []).map(t => `
                <option value="${t.id}">${Helpers.escapeHtml(t.title)}</option>
              `).join('')}
            </select>
          </div>
          <div>
            <div style="font-size: 0.7rem; font-weight: 600; color: var(--text-3); margin-bottom: 4px;">Benutzer</div>
            <select id="admin-task-user-select" style="width: 100%; padding: 8px 10px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text);">
              <option value="">-- Benutzer auswählen --</option>
              ${sortedUsers.map(u => `
                <option value="${u.id}">${Helpers.escapeHtml(u.name || u.email)} (${u.role})</option>
              `).join('')}
            </select>
          </div>
          <div>
            <button id="admin-assign-task-btn" class="btn btn-primary" style="width: 100%;">📌 Zuweisen</button>
          </div>
        </div>
        <div id="admin-assign-task-result" style="margin-top: 12px; display: none;"></div>
      </div>
    `;

    // ──────────────────────────────────────────────────────────
    // User-Tabelle
    // ──────────────────────────────────────────────────────────
    const userRows = sortedUsers.map(user => {
      const isAdmin = user.role === 'admin';
      const currentPortfolios = user.portfolios || [];
      const availableProjects = projects.filter(p => !currentPortfolios.includes(p.id));

      const portfolioHtml = isAdmin ? `
        <span style="font-size: 0.8rem; color: var(--text-3);">👑 Admin – uneingeschränkt</span>
      ` : `
        <div style="display: flex; flex-direction: column; gap: 8px;">
          <div class="portfolio-tags-container" data-user-id="${user.id}" style="display: flex; flex-wrap: wrap; gap: 4px;">
            ${currentPortfolios.map(pId => {
              const project = projects.find(p => p.id === pId);
              return project ? `
                <span class="portfolio-tag" data-project-id="${pId}" data-user-id="${user.id}" style="background: var(--primary-light); color: var(--text); padding: 2px 8px; border-radius: 12px; font-size: 0.75rem; display: inline-flex; align-items: center; gap: 4px; border: 1px solid var(--border);">
                  ${Helpers.escapeHtml(project.name)}
                  <button class="remove-portfolio-btn" data-project-id="${pId}" data-user-id="${user.id}" style="background: none; border: none; color: var(--danger); cursor: pointer; font-size: 0.7rem; padding: 0 2px;" title="Entfernen">✕</button>
                </span>
              ` : '';
            }).join('')}
            ${currentPortfolios.length === 0 ? '<span style="font-size: 0.7rem; color: var(--text-3);">Keine Portfolios</span>' : ''}
          </div>
          <div style="display: flex; gap: 4px; align-items: center;">
            <select class="add-portfolio-select" data-user-id="${user.id}" style="flex: 1; padding: 4px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem;">
              <option value="">-- Portfolio hinzufügen --</option>
              ${availableProjects.map(p => `
                <option value="${p.id}">${Helpers.escapeHtml(p.name)}</option>
              `).join('')}
            </select>
            <button class="add-portfolio-btn" data-user-id="${user.id}" style="padding: 4px 8px; border-radius: 4px; border: 1px solid var(--border); background: #22c55e; color: white; font-size: 0.8rem; cursor: pointer; font-weight: 700; min-width: 28px; display: inline-flex; align-items: center; justify-content: center;">+</button>
          </div>
        </div>
      `;

      // NEU: User-spezifische Task-Zuweisung anzeigen
      const userTasks = (tasks || []).filter(t => t.assigned_to && t.assigned_to.includes(user.id));
      const userTasksHtml = userTasks.length > 0 ? userTasks.map(t => `
        <span style="background: var(--surface2); padding: 2px 8px; border-radius: 12px; font-size: 0.65rem; border: 1px solid var(--border); display: inline-block; margin: 2px;">${Helpers.escapeHtml(t.title)}</span>
      `).join('') : '<span style="font-size: 0.7rem; color: var(--text-3);">Keine Tasks</span>';

      return `
        <tr style="border-bottom: 1px solid var(--border);" data-user-id="${user.id}">
          <td style="padding: 10px; font-weight: 500;">${Helpers.escapeHtml(user.name || user.id)}</td>
          <td style="padding: 10px;">${Helpers.escapeHtml(user.email || '—')}</td>
          <td style="padding: 10px;">
            <select class="role-select" data-user-id="${user.id}" style="padding: 4px 8px; border-radius: 4px; border: 1px solid var(--border); background: var(--surface); color: var(--text);">
              <option value="admin" ${user.role === 'admin' ? 'selected' : ''}>Admin</option>
              <option value="team" ${user.role === 'team' ? 'selected' : ''}>Team</option>
              <option value="kunde" ${user.role === 'kunde' ? 'selected' : ''}>Kunde</option>
            </select>
          </td>
          <td style="padding: 10px; min-width: 200px;">
            ${portfolioHtml}
          </td>
          <td style="padding: 10px; min-width: 150px;">
            <div style="display: flex; flex-wrap: wrap; gap: 4px;">
              ${userTasksHtml}
            </div>
          </td>
          <td style="padding: 10px;">
            ${isAdmin ? `
              <span style="font-size: 0.7rem; color: var(--text-3);">🔒 Admin</span>
            ` : `
              <button class="btn btn-danger btn-sm delete-user-btn" data-user-id="${user.id}" style="padding: 4px 8px; font-size: 0.7rem;">Löschen</button>
            `}
          </td>
        </tr>
      `;
    }).join('');

    const html = `
      <div style="padding: 16px;">
        <h2 style="margin-bottom: 20px; font-size: 1.2rem; font-weight: 700;">👑 Admin Panel — Benutzerverwaltung</h2>
        
        <!-- STATISTIK -->
        <div style="display: grid; grid-template-columns: repeat(4, 1fr); gap: 16px; margin-bottom: 30px;">
          <div style="background: var(--surface); border-radius: 12px; padding: 16px; border: 1px solid var(--border);">
            <div style="font-size: 0.75rem; color: var(--text-3);">👥 Gesamt</div>
            <div style="font-size: 1.5rem; font-weight: 700;">${stats.total}</div>
          </div>
          <div style="background: var(--surface); border-radius: 12px; padding: 16px; border: 1px solid var(--border);">
            <div style="font-size: 0.75rem; color: var(--text-3);">👑 Admin</div>
            <div style="font-size: 1.5rem; font-weight: 700; color: #EF4444;">${stats.admin}</div>
          </div>
          <div style="background: var(--surface); border-radius: 12px; padding: 16px; border: 1px solid var(--border);">
            <div style="font-size: 0.75rem; color: var(--text-3);">👥 Team</div>
            <div style="font-size: 1.5rem; font-weight: 700; color: #3B82F6;">${stats.team}</div>
          </div>
          <div style="background: var(--surface); border-radius: 12px; padding: 16px; border: 1px solid var(--border);">
            <div style="font-size: 0.75rem; color: var(--text-3);">👤 Kunde</div>
            <div style="font-size: 1.5rem; font-weight: 700; color: #10B981;">${stats.kunde}</div>
          </div>
        </div>

        <!-- USER ERSTELLEN -->
        ${createUserHtml}

        <!-- TASK ZUWEISUNG -->
        ${taskAssignmentHtml}

        <!-- USER TABELLE -->
        <div style="overflow-x: auto;">
          <table style="width: 100%; border-collapse: collapse; background: var(--surface); border-radius: 12px; overflow: hidden;">
            <thead>
              <tr style="background: var(--surface2); border-bottom: 2px solid var(--border);">
                <th style="padding: 12px; text-align: left;">Name</th>
                <th style="padding: 12px; text-align: left;">E-Mail</th>
                <th style="padding: 12px; text-align: left;">Rolle</th>
                <th style="padding: 12px; text-align: left;">Portfolios</th>
                <th style="padding: 12px; text-align: left;">Zugewiesene Tasks</th>
                <th style="padding: 12px; text-align: left;">Aktion</th>
              </tr>
            </thead>
            <tbody>
              ${userRows}
            </tbody>
          </table>
        </div>
      </div>
    `;

    container.innerHTML = html;

    // ──────────────────────────────────────────────────────────
    // EVENT-LISTENER
    // ──────────────────────────────────────────────────────────

    // 1. User anlegen
    document.getElementById('admin-create-user-btn')?.addEventListener('click', async () => {
      const name = document.getElementById('admin-new-user-name').value.trim();
      const email = document.getElementById('admin-new-user-email').value.trim();
      const role = document.getElementById('admin-new-user-role').value;
      const resultDiv = document.getElementById('admin-create-user-result');

      if (!name || !email) {
        resultDiv.style.display = 'block';
        resultDiv.innerHTML = `<span style="color: #EF4444;">❌ Bitte Name und E-Mail eingeben!</span>`;
        return;
      }

      resultDiv.style.display = 'block';
      resultDiv.innerHTML = `<span style="color: #F59E0B;">⏳ Benutzer wird angelegt...</span>`;

      try {
        const result = await this._createUser(name, email, role);
        
        if (result.success) {
          resultDiv.innerHTML = `
            <span style="color: #10B981;">✅ Benutzer erfolgreich angelegt!</span><br>
            <span style="font-size: 0.85rem; color: var(--text-3);">
              📧 Einladung wurde an ${email} gesendet.<br>
              🔑 Temporäres Passwort: <code style="background: var(--surface); padding: 2px 8px; border-radius: 4px;">${result.temporaryPassword || 'Welcome2026!'}</code>
            </span>
          `;
          
          // Formular leeren
          document.getElementById('admin-new-user-name').value = '';
          document.getElementById('admin-new-user-email').value = '';
          
          // Tabelle neu laden
          const { users: updatedUsers, projects: updatedProjects, tasks: updatedTasks } = await this._loadAllData();
          AppState.users = updatedUsers;
          AppState.projects = updatedProjects;
          AppState.tasks = updatedTasks || [];
          this._renderAdminPanel(updatedUsers, updatedProjects, updatedTasks || []);
          
          Components.toast('✅ Benutzer angelegt und Einladung gesendet!', 'success');
        } else {
          resultDiv.innerHTML = `<span style="color: #EF4444;">❌ Fehler: ${result.error}</span>`;
        }
      } catch (err) {
        resultDiv.innerHTML = `<span style="color: #EF4444;">❌ Fehler: ${err.message}</span>`;
      }
    });

    // 2. Task zuweisen
    document.getElementById('admin-assign-task-btn')?.addEventListener('click', async () => {
      const taskId = document.getElementById('admin-task-select').value;
      const userId = document.getElementById('admin-task-user-select').value;
      const resultDiv = document.getElementById('admin-assign-task-result');

      if (!taskId || !userId) {
        resultDiv.style.display = 'block';
        resultDiv.innerHTML = `<span style="color: #EF4444;">❌ Bitte Task und Benutzer auswählen!</span>`;
        return;
      }

      resultDiv.style.display = 'block';
      resultDiv.innerHTML = `<span style="color: #F59E0B;">⏳ Task wird zugewiesen...</span>`;

      try {
        await this._assignTaskToUser(taskId, userId);
        resultDiv.innerHTML = `<span style="color: #10B981;">✅ Task erfolgreich zugewiesen!</span>`;
        
        // Tabelle neu laden
        const { users: updatedUsers, projects: updatedProjects, tasks: updatedTasks } = await this._loadAllData();
        AppState.users = updatedUsers;
        AppState.projects = updatedProjects;
        AppState.tasks = updatedTasks || [];
        this._renderAdminPanel(updatedUsers, updatedProjects, updatedTasks || []);
        
        Components.toast('✅ Task zugewiesen!', 'success');
      } catch (err) {
        resultDiv.innerHTML = `<span style="color: #EF4444;">❌ Fehler: ${err.message}</span>`;
      }
    });

    // 3. Rolle ändern
    document.querySelectorAll('.role-select').forEach(select => {
      select.addEventListener('change', async (e) => {
        const userId = e.target.dataset.userId;
        const newRole = e.target.value;
        await this._updateUserRole(userId, newRole);
        const { users: updatedUsers, projects: updatedProjects, tasks: updatedTasks } = await this._loadAllData();
        AppState.users = updatedUsers;
        AppState.projects = updatedProjects;
        AppState.tasks = updatedTasks || [];
        this._renderAdminPanel(updatedUsers, updatedProjects, updatedTasks || []);
        Components.toast(`✅ Rolle geändert zu ${newRole}`, 'success');
      });
    });

    // 4. Portfolio hinzufügen
    document.querySelectorAll('.add-portfolio-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const userId = btn.dataset.userId;
        const select = document.querySelector(`.add-portfolio-select[data-user-id="${userId}"]`);
        const projectId = select?.value;
        if (!projectId) {
          Components.toast('❌ Bitte ein Portfolio auswählen', 'warning');
          return;
        }
        const user = users.find(u => u.id === userId);
        if (!user) return;
        if (user.role === 'admin') {
          Components.toast('❌ Admin benötigt keine Portfolios', 'warning');
          return;
        }
        const currentPortfolios = user.portfolios || [];
        if (currentPortfolios.includes(projectId)) {
          Components.toast('❌ Portfolio bereits zugewiesen', 'warning');
          return;
        }
        
        await this._updateUserPortfolios(userId, [...currentPortfolios, projectId]);
        
        const { users: updatedUsers, projects: updatedProjects, tasks: updatedTasks } = await this._loadAllData();
        AppState.users = updatedUsers;
        AppState.projects = updatedProjects;
        AppState.tasks = updatedTasks || [];
        this._renderAdminPanel(updatedUsers, updatedProjects, updatedTasks || []);
        
        Components.toast('✅ Portfolio hinzugefügt', 'success');
      });
    });

    // 5. Portfolio entfernen
    document.querySelectorAll('.remove-portfolio-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        e.stopPropagation();
        const userId = btn.dataset.userId;
        const projectId = btn.dataset.projectId;
        const user = users.find(u => u.id === userId);
        if (!user) return;
        if (user.role === 'admin') {
          Components.toast('❌ Admin benötigt keine Portfolios', 'warning');
          return;
        }
        const currentPortfolios = user.portfolios || [];
        const updated = currentPortfolios.filter(id => id !== projectId);
        
        await this._updateUserPortfolios(userId, updated);
        
        const { users: updatedUsers, projects: updatedProjects, tasks: updatedTasks } = await this._loadAllData();
        AppState.users = updatedUsers;
        AppState.projects = updatedProjects;
        AppState.tasks = updatedTasks || [];
        this._renderAdminPanel(updatedUsers, updatedProjects, updatedTasks || []);
        
        Components.toast('✅ Portfolio entfernt', 'success');
      });
    });

    // 6. User löschen
    document.querySelectorAll('.delete-user-btn').forEach(btn => {
      btn.addEventListener('click', async (e) => {
        const userId = btn.dataset.userId;
        const user = users.find(u => u.id === userId);
        if (user?.role === 'admin') {
          Components.toast('❌ Admin kann nicht gelöscht werden', 'error');
          return;
        }
        if (confirm(`Benutzer "${user?.name || userId}" wirklich löschen?`)) {
          await this._deleteUser(userId);
          const { users: updatedUsers, projects: updatedProjects, tasks: updatedTasks } = await this._loadAllData();
          AppState.users = updatedUsers;
          AppState.projects = updatedProjects;
          AppState.tasks = updatedTasks || [];
          this._renderAdminPanel(updatedUsers, updatedProjects, updatedTasks || []);
          Components.toast('✅ Benutzer gelöscht', 'success');
        }
      });
    });
  },

  // ──────────────────────────────────────────────────────────
  // NEU: USER ANLEGEN (mit Einladung)
  // ──────────────────────────────────────────────────────────
  async _createUser(name, email, role) {
    try {
      const temporaryPassword = 'Welcome2026!';
      
      // 1. User in Supabase Auth anlegen
      const { data: authData, error: authError } = await window._supabase.auth.admin.createUser({
        email: email,
        password: temporaryPassword,
        email_confirm: true,
        user_metadata: { name: name, role: role }
      });

      if (authError) throw authError;
      if (!authData?.user) throw new Error('User konnte nicht angelegt werden');

      const userId = authData.user.id;

      // 2. Profil in profiles Tabelle anlegen
      const { error: profileError } = await window._supabase
        .from('profiles')
        .insert({
          id: userId,
          name: name,
          email: email,
          role: role,
          portfolios: [],
          created_at: new Date().toISOString()
        });

      if (profileError) throw profileError;

      // 3. Einladungs-Link generieren
      const inviteLink = `${window.location.origin}?invite=${userId}`;

      // 4. Einladungs-E-Mail senden (über Edge Function)
      try {
        const { data: { session } } = await window._supabase.auth.getSession();
        await fetch('https://emrjsdsdsqyoeuvglibm.supabase.co/functions/v1/send-invite', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token || ''}`
          },
          body: JSON.stringify({
            email: email,
            name: name,
            role: role,
            temporaryPassword: temporaryPassword,
            inviteLink: inviteLink
          })
        });
      } catch (emailErr) {
        console.warn('Email-Versand fehlgeschlagen, aber User wurde angelegt:', emailErr);
      }

      return {
        success: true,
        userId: userId,
        temporaryPassword: temporaryPassword,
        inviteLink: inviteLink
      };

    } catch (err) {
      console.error('Fehler beim Erstellen des Users:', err);
      return {
        success: false,
        error: err.message
      };
    }
  },

  // ──────────────────────────────────────────────────────────
  // NEU: TASK ZUWEISEN
  // ──────────────────────────────────────────────────────────
  async _assignTaskToUser(taskId, userId) {
    try {
      // Aktuellen Task laden
      const { data: task, error: loadError } = await window._supabase
        .from('tasks')
        .select('assigned_to')
        .eq('id', taskId)
        .single();

      if (loadError) throw loadError;

      const assignedTo = task.assigned_to || [];
      if (assignedTo.includes(userId)) {
        throw new Error('Task bereits diesem User zugewiesen');
      }

      assignedTo.push(userId);

      const { error: updateError } = await window._supabase
        .from('tasks')
        .update({ assigned_to: assignedTo })
        .eq('id', taskId);

      if (updateError) throw updateError;

      // Auch in AppState aktualisieren
      const appTask = AppState.tasks.find(t => t.id === taskId);
      if (appTask) {
        if (!appTask.assignedTo) appTask.assignedTo = [];
        if (!appTask.assignedTo.includes(userId)) {
          appTask.assignedTo.push(userId);
        }
      }

      Components.toast('✅ Task zugewiesen!', 'success');

    } catch (err) {
      console.error('Fehler beim Task-Zuweisen:', err);
      throw err;
    }
  },

  // ──────────────────────────────────────────────────────────
  // BESTEHENDE METHODEN
  // ──────────────────────────────────────────────────────────

  async _updateUserRole(userId, newRole) {
    try {
      const { error } = await window._supabase
        .from('profiles')
        .update({ role: newRole })
        .eq('id', userId);
      if (error) throw error;
    } catch (err) {
      console.error('Fehler beim Aktualisieren der Rolle:', err);
      Components.toast('❌ Fehler beim Aktualisieren', 'error');
      throw err;
    }
  },

  async _updateUserPortfolios(userId, portfolios) {
    try {
      const { data: { session } } = await window._supabase.auth.getSession();
      const response = await fetch('https://emrjsdsdsqyoeuvglibm.supabase.co/functions/v1/update-user-portfolios', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token || ''}`
        },
        body: JSON.stringify({ userId, portfolios })
      });

      const result = await response.json();
      if (!response.ok) throw new Error(result.error || 'Fehler beim Speichern');
      return result.data;
    } catch (err) {
      console.error('Fehler beim Aktualisieren der Portfolios:', err);
      Components.toast('❌ Fehler beim Aktualisieren: ' + err.message, 'error');
      throw err;
    }
  },

  async _deleteUser(userId) {
    try {
      const { data: { user } } = await window._supabase.auth.getUser();
      if (!user) throw new Error('Nicht eingeloggt');

      const { data: profile } = await window._supabase
        .from('profiles')
        .select('role')
        .eq('id', user.id)
        .single();
      
      if (profile?.role !== 'admin') throw new Error('Keine Admin-Rechte');

      const { error: profileError } = await window._supabase
        .from('profiles')
        .delete()
        .eq('id', userId);
      
      if (profileError) throw profileError;

      // Auch aus Auth löschen
      try {
        await window._supabase.auth.admin.deleteUser(userId);
      } catch (authErr) {
        console.warn('Auth-Löschung fehlgeschlagen (aber Profil gelöscht):', authErr);
      }

    } catch (err) {
      console.error('Fehler beim Löschen des Benutzers:', err);
      Components.toast('❌ Fehler beim Löschen: ' + err.message, 'error');
      throw err;
    }
  }

};