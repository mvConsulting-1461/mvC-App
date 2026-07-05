/* js/ui/auth.js — Login-Modal, Auth-UI, Realtime & Registrierung */

function showLoginModal() {
  const modal = document.getElementById('login-modal');
  if (modal) modal.style.display = 'flex';
}

function hideLoginModal() {
  const modal = document.getElementById('login-modal');
  if (modal) modal.style.display = 'none';
}

// ──────────────────────────────────────────────────────────
// ROLLEN-FUNKTIONEN
// ──────────────────────────────────────────────────────────

async function loadUserRole(userId) {
  try {
    const { data, error } = await window._supabase
      .from('profiles')
      .select('role')
      .eq('id', userId)
      .single();

    if (error) {
      console.warn('Fehler beim Laden der Rolle:', error);
      return 'team';
    }
    return data?.role || 'team';
  } catch (err) {
    console.warn('Fehler beim Laden der Rolle:', err);
    return 'team';
  }
}

async function setUserRole(userId) {
  const role = await loadUserRole(userId);
  if (typeof AppState !== 'undefined') {
    AppState.currentUserRole = role;
  }
  return role;
}

// ──────────────────────────────────────────────────────────
// LOGIN
// ──────────────────────────────────────────────────────────

async function handleLogin() {
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const errorDiv = document.getElementById('login-error');

  if (!email || !password) {
    errorDiv.textContent = 'Bitte E-Mail und Passwort eingeben';
    return;
  }

  try {
    if (typeof signIn === 'undefined') throw new Error('signIn nicht verfügbar');
    const result = await signIn(email, password);
    errorDiv.textContent = '';
    hideLoginModal();

    if (result && result.user) {
      await setUserRole(result.user.id);
      console.log('🔑 Benutzerrolle:', AppState.currentUserRole);
    }

    if (typeof Filters !== 'undefined') {
      Filters.setSearch('');
      Filters.reset();
    }

    if (typeof Tasks !== 'undefined' && Tasks.loadAll) {
      await Tasks.loadAll();
    }
    if (typeof Projects !== 'undefined' && Projects.loadAll) {
      await Projects.loadAll();
    }

    if (typeof subscribeToChanges !== 'undefined') {
      subscribeToChanges();
    }

    if (typeof Render !== 'undefined') Render.refreshAll();
    if (typeof Components !== 'undefined') Components.toast(`✅ Willkommen, ${email}!`, 'success');
  } catch (err) {
    errorDiv.textContent = err.message || 'Login fehlgeschlagen';
  }
}

// ──────────────────────────────────────────────────────────
// ⛔ REGISTRIERUNG – DEAKTIVIERT ⛔
// ──────────────────────────────────────────────────────────

async function handleSignup() {
  // ═══════════════════════════════════════════════════════════
  // ❌ REGISTRIERUNG DEAKTIVIERT
  // Nur Admins können User über das Admin-Panel anlegen.
  // ═══════════════════════════════════════════════════════════
  
  console.warn('⛔ Registrierung ist deaktiviert. Nur Admins können User anlegen.');
  
  const errorDiv = document.getElementById('login-error');
  errorDiv.textContent = '❌ Registrierung ist deaktiviert. Bitte kontaktiere den Administrator.';
  
  if (typeof Components !== 'undefined') {
    Components.toast('❌ Registrierung ist deaktiviert. Bitte kontaktiere den Administrator.', 'error');
  }
  
  return;
  
  /* ═══════════════════════════════════════════════════════════
     ORIGINAL-CODE (auskommentiert – für spätere Reaktivierung)
     ═══════════════════════════════════════════════════════════
  
  const email = document.getElementById('login-email').value;
  const password = document.getElementById('login-password').value;
  const errorDiv = document.getElementById('login-error');

  if (!email || !password) {
    errorDiv.textContent = 'Bitte E-Mail und Passwort eingeben';
    return;
  }

  if (password.length < 6) {
    errorDiv.textContent = 'Passwort muss mindestens 6 Zeichen haben';
    return;
  }

  try {
    if (typeof signUp === 'undefined') throw new Error('signUp nicht verfügbar');

    const result = await signUp(email, password);

    if (result && result.user) {
      const serviceRoleKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVtcmpzZHNkc3F5b2V1dmdsaWJtIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4MTU1MTY1MSwiZXhwIjoyMDk3MTI3NjUxfQ.0xnoIGsiTTu08379ZbEltPMaVWjlylXZc7wiY5VAW8U';

      const serviceClient = window.supabase.createClient(
        window._supabase.supabaseUrl,
        serviceRoleKey
      );

      const { error: profileError } = await serviceClient
        .from('profiles')
        .insert({
          id: result.user.id,
          name: email.split('@')[0],
          role: 'team'
        });

      if (profileError) {
        console.error('❌ Fehler beim Anlegen des Profils (Service-Role):', profileError);
        Components.toast('❌ Profil konnte nicht angelegt werden – bitte kontaktiere den Admin.', 'error');
      } else {
        Components.toast('✅ Benutzer erfolgreich registriert!', 'success');
      }
    }

    await signIn(email, password);
    hideLoginModal();

    if (typeof Filters !== 'undefined') {
      Filters.setSearch('');
      Filters.reset();
    }

    if (typeof Tasks !== 'undefined' && Tasks.loadAll) {
      await Tasks.loadAll();
    }
    if (typeof Projects !== 'undefined' && Projects.loadAll) {
      await Projects.loadAll();
    }

    if (typeof subscribeToChanges !== 'undefined') {
      subscribeToChanges();
    }

    if (typeof Render !== 'undefined') Render.refreshAll();
    if (typeof Components !== 'undefined') Components.toast(`✅ Registrierung erfolgreich!`, 'success');

  } catch (err) {
    errorDiv.textContent = err.message || 'Registrierung fehlgeschlagen';
  }
  */
}

// ──────────────────────────────────────────────────────────
// LOGOUT
// ──────────────────────────────────────────────────────────

async function handleLogout() {
  if (typeof signOut !== 'undefined') {
    await signOut();
    if (typeof AppState !== 'undefined') {
      AppState.currentUserRole = null;
      AppState.tasks = [];
      AppState.projects = [];
    }

    if (typeof realtimeChannel !== 'undefined' && realtimeChannel) {
      realtimeChannel.unsubscribe();
      realtimeChannel = null;
      console.log('📡 Realtime getrennt');
    }

    if (typeof Render !== 'undefined') Render.refreshAll();
    if (typeof Components !== 'undefined') Components.toast('👋 Erfolgreich ausgeloggt', 'info');
    setTimeout(() => showLoginModal(), 500);
  } else {
    if (typeof Components !== 'undefined') Components.toast('❌ Logout nicht verfügbar', 'error');
  }
}

// ──────────────────────────────────────────────────────────
// EVENT LISTENER
// ──────────────────────────────────────────────────────────

document.addEventListener('DOMContentLoaded', () => {
  const loginBtn = document.getElementById('login-btn');
  const signupBtn = document.getElementById('signup-btn');
  const closeBtn = document.getElementById('close-login-modal');

  if (loginBtn) loginBtn.onclick = handleLogin;
  
  // ═══════════════════════════════════════════════════════════
  // ❌ SIGNUP BUTTON – Registrierung deaktiviert
  // ═══════════════════════════════════════════════════════════
  if (signupBtn) {
    signupBtn.onclick = function(e) {
      e.preventDefault();
      Components.toast('❌ Registrierung ist deaktiviert. Bitte kontaktiere den Administrator.', 'error');
      document.getElementById('login-error').textContent = '❌ Registrierung ist deaktiviert. Bitte kontaktiere den Administrator.';
    };
  }
  
  // ═══════════════════════════════════════════════════════════
  // ALTERNATIVE: Registrierungs-Button ausblenden
  // ═══════════════════════════════════════════════════════════
  // if (signupBtn) {
  //   signupBtn.style.display = 'none';
  // }
  
  if (closeBtn) closeBtn.onclick = hideLoginModal;

  if (typeof getCurrentUser !== 'undefined') {
    getCurrentUser().then(async user => {
      if (!user) {
        setTimeout(() => showLoginModal(), 500);
      } else {
        if (typeof AppState !== 'undefined') {
          await setUserRole(user.id);
          if (typeof Components !== 'undefined') {
            Components.toast(`🔐 Eingeloggt als ${user.email} (${AppState.currentUserRole})`, 'info');
          }
          if (typeof Filters !== 'undefined') {
            Filters.setSearch('');
            Filters.reset();
          }
          if (typeof Tasks !== 'undefined' && Tasks.loadAll) {
            await Tasks.loadAll();
          }
          if (typeof Projects !== 'undefined' && Projects.loadAll) {
            await Projects.loadAll();
          }
          if (typeof subscribeToChanges !== 'undefined') {
            subscribeToChanges();
          }
          if (typeof Render !== 'undefined') Render.refreshAll();
        }
      }
    }).catch(err => {
      console.warn('Fehler beim Prüfen des Benutzers:', err);
      setTimeout(() => showLoginModal(), 500);
    });
  } else {
    setTimeout(() => showLoginModal(), 500);
  }
});

// ──────────────────────────────────────────────────────────
// GLOBALE FUNKTIONEN
// ──────────────────────────────────────────────────────────

window.showLoginModal = showLoginModal;
window.hideLoginModal = hideLoginModal;
window.handleLogout = handleLogout;