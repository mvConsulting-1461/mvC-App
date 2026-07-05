/* js/supabase.js — Supabase Client & Auth-Funktionen (ohne doppelte Deklaration) */

// Supabase-Konfiguration (aus deinem Supabase-Dashboard: Settings → API)
const SUPABASE_URL = 'https://emrjsdsdsqyoeuvglibm.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImVtcmpzZHNkc3F5b2V1dmdsaWJtIiwicm9sZSI6ImFub24iLCJpYXQiOjE3ODE1NTE2NTEsImV4cCI6MjA5NzEyNzY1MX0.hoWApBcA11CMj9Jo04CBicCYfmKRCaYxQS5ZNVWW7vc';                 // ② Ersetzen!

// Supabase-Client initialisieren (global)
window._supabase = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// ⭐ Globale Variable für aktuellen Benutzer
let currentUser = null;

// ──────────────────────────────────────────────────────────
// AUTH-FUNKTIONEN
// ──────────────────────────────────────────────────────────

async function signUp(email, password) {
  const { data, error } = await window._supabase.auth.signUp({ email, password });
  if (error) throw error;
  return data;
}

async function signIn(email, password) {
  const { data, error } = await window._supabase.auth.signInWithPassword({ email, password });
  if (error) throw error;
  currentUser = data.user;
  if (typeof AppState !== 'undefined') AppState.currentUser = currentUser;
  return data;
}

async function signOut() {
  const { error } = await window._supabase.auth.signOut();
  if (error) throw error;
  currentUser = null;
  if (typeof AppState !== 'undefined') AppState.currentUser = null;
}

async function getCurrentUser() {
  const { data: { user } } = await window._supabase.auth.getUser();
  currentUser = user;
  if (typeof AppState !== 'undefined') AppState.currentUser = currentUser;
  return currentUser;
}

// ──────────────────────────────────────────────────────────
// EXPORT (global verfügbar machen)
// ──────────────────────────────────────────────────────────
window.signUp = signUp;
window.signIn = signIn;
window.signOut = signOut;
window.getCurrentUser = getCurrentUser;

console.log('✅ Supabase Client initialisiert');