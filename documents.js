/* views/documents.js — Document Management mit Supabase Storage (Cloud-only) */

const DocumentsView = {

  _foldersKey: 'projectflow_document_folders',

  // ──────────────────────────────────────────────────────────
  // ORDNER (bleiben im localStorage – einfache Struktur)
  // ──────────────────────────────────────────────────────────
  getDefaultFolders() {
    return [
      { id: 'root', name: 'Alle Dokumente', parent: null, isRoot: true }
    ];
  },

  getFolders() {
    const stored = localStorage.getItem(this._foldersKey);
    let folders = stored ? JSON.parse(stored) : [];
    if (folders.length === 0) folders = this.getDefaultFolders();
    if (!folders.find(f => f.id === 'root')) {
      folders.unshift({ id: 'root', name: 'Alle Dokumente', parent: null, isRoot: true });
    }
    return folders;
  },

  _saveFolders(folders) {
    localStorage.setItem(this._foldersKey, JSON.stringify(folders));
  },

  createFolder(name, parentId = 'root') {
    const folders = this.getFolders();
    const newId = generateId('folder');
    folders.push({
      id: newId,
      name: name.trim(),
      parent: parentId,
      isRoot: false
    });
    this._saveFolders(folders);
    this._currentFolderId = newId;
    this.render();
    return newId;
  },

  updateFolderName(folderId, newName) {
    let folders = this.getFolders();
    const folder = folders.find(f => f.id === folderId);
    if (folder && !folder.isRoot) {
      folder.name = newName.trim();
      this._saveFolders(folders);
      this.render();
    }
  },

  deleteFolder(folderId) {
    let folders = this.getFolders();
    const folder = folders.find(f => f.id === folderId);
    if (!folder || folder.isRoot) return;

    folders = folders.filter(f => f.id !== folderId);
    this._saveFolders(folders);

    // Dokumente aus Supabase löschen
    this._deleteFolderDocuments(folderId);

    if (this._currentFolderId === folderId) {
      this._currentFolderId = 'root';
    }
    this.render();
  },

  async _deleteFolderDocuments(folderId) {
    const user = await getCurrentUser();
    if (!user) return;

    // 1. Alle Dokumente in diesem Ordner aus Supabase laden
    const { data: docs, error } = await window._supabase
      .from('documents')
      .select('*')
      .eq('folder_id', folderId)
      .eq('user_id', user.id);

    if (error || !docs) return;

    // 2. Jede Datei aus Storage löschen
    for (const doc of docs) {
      const { error: deleteError } = await window._supabase
        .storage
        .from('documents')
        .remove([doc.path]);
      if (deleteError) console.warn('Fehler beim Löschen von Storage:', deleteError);
    }

    // 3. Metadaten aus Tabelle löschen
    await window._supabase
      .from('documents')
      .delete()
      .eq('folder_id', folderId)
      .eq('user_id', user.id);
  },

  // ──────────────────────────────────────────────────────────
  // DOKUMENTE AUS SUPABASE LADEN
  // ──────────────────────────────────────────────────────────
  async getDocuments(folderId = null) {
    const user = await getCurrentUser();
    if (!user) return [];

    let query = window._supabase
      .from('documents')
      .select('*')
      .eq('user_id', user.id);

    if (folderId) {
      query = query.eq('folder_id', folderId);
    }

    const { data, error } = await query;
    if (error) {
      console.error('Fehler beim Laden der Dokumente:', error);
      return [];
    }
    return data || [];
  },

  // ──────────────────────────────────────────────────────────
  // DOKUMENT HOCHLADEN (in Supabase Storage)
  // ──────────────────────────────────────────────────────────
  async addDocument(file, folderId) {
  const user = await getCurrentUser();
  if (!user) {
    Components.toast('❌ Bitte zuerst einloggen!', 'error');
    return null;
  }

  try {
    // 1. Datei in Storage hochladen
    const filePath = `${user.id}/${folderId || 'root'}/${file.name}`;
    const { error: uploadError } = await window._supabase
      .storage
      .from('documents')
      .upload(filePath, file, {
        cacheControl: '3600',
        upsert: true
      });

    if (uploadError) throw uploadError;

    // 2. Metadaten in Tabelle speichern
    const newDoc = {
      id: generateId('doc'),
      name: file.name,
      size: file.size,
      type: file.type,
      path: filePath,
      folder_id: folderId || 'root',
      user_id: user.id
    };

    const { data, error } = await window._supabase
      .from('documents')
      .insert(newDoc)
      .select();

    if (error) throw error;

    if (data && data.length > 0) {
      this.render();
      return data[0];
    }
    return null;
  } catch (err) {
    console.error('Upload-Fehler:', err);
    Components.toast(`❌ Fehler beim Hochladen: ${err.message}`, 'error');
    return null;
  }
},

  // ──────────────────────────────────────────────────────────
  // DOKUMENT LÖSCHEN (aus Storage und Tabelle)
  // ──────────────────────────────────────────────────────────
  async deleteDocument(docId) {
    const user = await getCurrentUser();
    if (!user) return;

    try {
      // 1. Metadaten laden
      const { data: doc, error } = await window._supabase
        .from('documents')
        .select('*')
        .eq('id', docId)
        .eq('user_id', user.id)
        .single();

      if (error || !doc) throw error || new Error('Dokument nicht gefunden');

      // 2. Datei aus Storage löschen
      const { error: deleteError } = await window._supabase
        .storage
        .from('documents')
        .remove([doc.path]);

      if (deleteError) throw deleteError;

      // 3. Metadaten aus Tabelle löschen
      const { error: dbError } = await window._supabase
        .from('documents')
        .delete()
        .eq('id', docId)
        .eq('user_id', user.id);

      if (dbError) throw dbError;

      this.render();
      Components.toast('✅ Dokument gelöscht', 'success');
    } catch (err) {
      console.error('Lösch-Fehler:', err);
      Components.toast(`❌ Fehler beim Löschen: ${err.message}`, 'error');
    }
  },

  // ──────────────────────────────────────────────────────────
  // DOKUMENT HERUNTERLADEN (aus Storage)
  // ──────────────────────────────────────────────────────────
  async downloadDocument(doc) {
    try {
      const { data, error } = await window._supabase
        .storage
        .from('documents')
        .download(doc.path);

      if (error) throw error;

      const url = URL.createObjectURL(data);
      const link = document.createElement('a');
      link.href = url;
      link.download = doc.name;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Download-Fehler:', err);
      Components.toast(`❌ Fehler beim Download: ${err.message}`, 'error');
    }
  },

  // ──────────────────────────────────────────────────────────
  // VORSCHAU (wie gehabt, aber mit Storage-URL)
  // ──────────────────────────────────────────────────────────
  async openPreview(doc) {
    try {
      const { data, error } = await window._supabase
        .storage
        .from('documents')
        .createSignedUrl(doc.path, 60); // 60 Sekunden gültig

      if (error) throw error;

      const previewUrl = data.signedUrl;
      let previewContent = '';
      const fileExt = doc.name.split('.').pop().toLowerCase();

      if (doc.type && doc.type.startsWith('image/')) {
        previewContent = `
          <div style="text-align: center; padding: 20px;">
            <img src="${previewUrl}" style="max-width: 100%; max-height: 70vh; border-radius: 8px;" alt="${Helpers.escapeHtml(doc.name)}">
          </div>
        `;
      } else if (fileExt === 'pdf') {
        previewContent = `
          <div style="height: 70vh;">
            <iframe src="${previewUrl}#toolbar=0" style="width: 100%; height: 100%; border: none; border-radius: 8px;"></iframe>
          </div>
        `;
      } else {
        previewContent = this._getUnavailablePreview(doc);
      }

      const modalBody = `
        <div style="min-width: 500px; max-width: 90vw; max-height: 85vh; overflow: hidden;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid var(--border);">
            <h3 style="margin: 0; font-size: 1rem;">📄 ${Helpers.escapeHtml(doc.name)}</h3>
            <button class="icon-btn" onclick="Components.closeModal()" style="font-size: 1.2rem;">✕</button>
          </div>
          <div style="overflow: auto; max-height: 65vh;">
            ${previewContent}
          </div>
          <div style="display: flex; justify-content: flex-end; margin-top: 16px; padding-top: 12px; border-top: 1px solid var(--border);">
            <button class="btn btn-primary" onclick="DocumentsView.downloadDocument(${JSON.stringify(doc).replace(/'/g, "&#39;")}); Components.closeModal();">📥 Herunterladen</button>
          </div>
        </div>
      `;

      if (typeof Components !== 'undefined' && Components.modal) {
        Components.modal(`Vorschau: ${Helpers.escapeHtml(doc.name)}`, modalBody);
      }
    } catch (err) {
      console.error('Vorschau-Fehler:', err);
      Components.toast('❌ Vorschau nicht verfügbar', 'error');
    }
  },

  _getUnavailablePreview(doc) {
    return `
      <div style="text-align: center; padding: 40px;">
        <span style="font-size: 3rem;">📎</span>
        <p style="margin: 16px 0; color: var(--text-3);">Für diesen Dateityp ist keine direkte Vorschau verfügbar.</p>
        <button class="btn btn-primary" onclick="DocumentsView.downloadDocument(${JSON.stringify(doc).replace(/'/g, "&#39;")});Components.closeModal()">📥 Herunterladen</button>
      </div>
    `;
  },

  // ──────────────────────────────────────────────────────────
  // RENDER-FUNKTION (asynchron)
  // ──────────────────────────────────────────────────────────
  _currentFolderId: 'root',

  setCurrentFolder(folderId) {
    this._currentFolderId = folderId;
    this.render();
  },

  async render() {
    const container = document.getElementById('view-container');
    if (!container) return;

    const folders = this.getFolders();
    const currentFolderId = this._currentFolderId;
    const docs = await this.getDocuments(currentFolderId);

    const visibleFolders = folders.filter(f => f.id !== 'root');
    const sortedFolders = [...visibleFolders].sort((a, b) => a.name.localeCompare(b.name));

    const renderFolderList = () => {
      if (sortedFolders.length === 0) {
        return '<div style="padding: 8px; color: var(--text-3);">Keine Ordner</div>';
      }
      return sortedFolders.map(folder => {
        const isActive = currentFolderId === folder.id;
        return `
          <div style="margin-bottom: 4px;">
            <div class="folder-item" data-folder-id="${folder.id}" style="display: flex; align-items: center; gap: 6px; padding: 6px 8px; border-radius: 6px; background: ${isActive ? 'var(--surface2)' : 'transparent'}; cursor: pointer;">
              <span style="font-size: 1rem; flex-shrink: 0;">📂</span>
              <span class="folder-name" data-folder-id="${folder.id}" style="flex: 1; font-size: 0.85rem; word-break: break-word;">${Helpers.escapeHtml(folder.name)}</span>
              <button class="icon-btn edit-folder-btn" data-folder-id="${folder.id}" style="opacity: 0.5; font-size: 0.7rem;" title="Umbenennen">✏️</button>
              <button class="icon-btn delete-folder-btn" data-folder-id="${folder.id}" style="opacity: 0.5; font-size: 0.7rem;" title="Löschen">✕</button>
            </div>
          </div>
        `;
      }).join('');
    };

    const formatFileSize = (bytes) => {
      if (bytes === 0) return '0 Bytes';
      const k = 1024;
      const sizes = ['Bytes', 'KB', 'MB', 'GB'];
      const i = Math.floor(Math.log(bytes) / Math.log(k));
      return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    };

    const formatDate = (isoString) => {
      if (!isoString) return '';
      const d = new Date(isoString);
      return d.toLocaleDateString('de-DE');
    };

    const docsHtml = docs.length === 0 ? `
      <div style="text-align: center; padding: 40px; color: var(--text-3);">
        <div style="font-size: 3rem; margin-bottom: 16px;">📄</div>
        <p>Keine Dokumente in diesem Ordner</p>
        <p style="font-size: 0.85rem;">Klicke auf "Datei hochladen", um Dokumente abzulegen.</p>
      </div>
    ` : `
      <div style="display: flex; flex-direction: column; gap: 8px;">
        ${docs.map(doc => `
          <div style="display: flex; align-items: center; gap: 12px; padding: 12px 16px; background: var(--surface); border-radius: 8px; border: 1px solid var(--border);">
            <span style="font-size: 1.2rem;">📄</span>
            <span style="flex: 1; font-weight: 500; color: var(--text);">${Helpers.escapeHtml(doc.name)}</span>
            <span style="font-size: 0.75rem; color: #ffffff !important; white-space: nowrap;">${formatFileSize(doc.size)}</span>
            <span style="font-size: 0.75rem; color: #ffffff !important; white-space: nowrap;">${formatDate(doc.created_at)}</span>
            <div style="display: flex; gap: 6px;">
              <button class="icon-btn" onclick="DocumentsView.openPreview(${JSON.stringify(doc).replace(/'/g, "&#39;")})" title="Vorschau">👁️</button>
              <button class="icon-btn" onclick="DocumentsView.downloadDocument(${JSON.stringify(doc).replace(/'/g, "&#39;")})" title="Download">⬇️</button>
              <button class="icon-btn danger-hover" onclick="DocumentsView.deleteDocument('${doc.id}')" title="Löschen">✕</button>
            </div>
          </div>
        `).join('')}
      </div>
    `;

    const currentFolder = folders.find(f => f.id === currentFolderId);
    const folderName = currentFolder ? currentFolder.name : 'Alle Dokumente';

    const html = `
      <div style="display: flex; height: calc(100vh - 120px); gap: 20px; padding: 16px;">
        
        <div style="width: 360px; flex-shrink: 0; background: var(--surface); border-radius: 12px; border: 1px solid var(--border); overflow-y: auto;">
          <div style="padding: 12px; border-bottom: 1px solid var(--border); font-weight: 700; font-size: 0.85rem;">📂 Ordner</div>
          <div style="padding: 8px;">
            <div id="new-folder-container" style="margin-bottom: 12px;">
              <button id="new-folder-btn" class="btn btn-ghost btn-sm" style="width: 100%;">+ Neuer Ordner</button>
            </div>
            <div id="folder-tree">
              ${renderFolderList()}
            </div>
          </div>
        </div>

        <div style="flex: 1; background: var(--surface); border-radius: 12px; border: 1px solid var(--border); display: flex; flex-direction: column; overflow: hidden;">
          <div style="padding: 12px; border-bottom: 1px solid var(--border); display: flex; justify-content: space-between; align-items: center;">
            <div style="font-weight: 700; font-size: 0.85rem;">📄 ${Helpers.escapeHtml(folderName)}</div>
            <button class="btn btn-primary" id="upload-doc-btn">+ Datei hochladen</button>
          </div>
          <div style="flex: 1; overflow-y: auto; padding: 16px;">
            ${docsHtml}
          </div>
        </div>
      </div>
    `;

    container.innerHTML = html;

    // Event-Listener für Ordner
    document.querySelectorAll('.folder-name').forEach(el => {
      const folderId = el.dataset.folderId;
      if (folderId) {
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this.setCurrentFolder(folderId);
        });
      }
    });

    document.querySelectorAll('.edit-folder-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const folderId = btn.dataset.folderId;
        const folder = folders.find(f => f.id === folderId);
        if (folder && !folder.isRoot) {
          const newName = prompt('Neuer Ordnername:', folder.name);
          if (newName && newName.trim()) {
            this.updateFolderName(folderId, newName.trim());
          }
        } else {
          alert('Root-Ordner kann nicht umbenannt werden.');
        }
      });
    });

    document.querySelectorAll('.delete-folder-btn').forEach(btn => {
      btn.addEventListener('click', (e) => {
        e.stopPropagation();
        const folderId = btn.dataset.folderId;
        const folder = folders.find(f => f.id === folderId);
        if (folder && !folder.isRoot) {
          if (confirm(`Ordner "${folder.name}" und alle darin enthaltenen Dokumente unwiderruflich löschen?`)) {
            this.deleteFolder(folderId);
          }
        } else {
          alert('Root-Ordner kann nicht gelöscht werden.');
        }
      });
    });

    // Neuen Ordner anlegen
    const newFolderBtn = document.getElementById('new-folder-btn');
    if (newFolderBtn) {
      newFolderBtn.onclick = () => {
        const name = prompt('Name des neuen Ordners:', 'Neuer Ordner');
        if (name && name.trim()) {
          this.createFolder(name.trim(), this._currentFolderId);
        }
      };
    }

    // Datei-Upload
    const uploadBtn = document.getElementById('upload-doc-btn');
    if (uploadBtn) {
      uploadBtn.onclick = () => {
        const input = document.createElement('input');
        input.type = 'file';
        input.multiple = true;
        input.onchange = async (e) => {
          const files = e.target.files;
          if (!files || files.length === 0) return;
          for (const file of files) {
            try {
              const result = await this.addDocument(file, this._currentFolderId);
              if (result) {
                Components.toast(`✅ ${file.name} hochgeladen`, 'success');
              }
            } catch (err) {
              Components.toast(`❌ Fehler bei ${file.name}`, 'error');
            }
          }
          this.render();
        };
        input.click();
      };
    }
  }

};