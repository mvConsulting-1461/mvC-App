/* views/documentsView.js — Document management view (einfache Ordnerliste) */

const DocumentsView = {

  _currentFolder: null,

  render() {
    console.log('DocumentsView.render() called'); // Debug
    
    if (!AppState.documents) {
      this.init();
    }
    
    // Hole alle Ordner (nur Root-Ordner für die Hauptansicht)
    const rootFolders = AppState.documents.folders.filter(f => !f.parentId);
    
    let foldersHtml = '';
    if (rootFolders.length === 0) {
      foldersHtml = `
        <div class="documents-empty" style="text-align: center; padding: 60px 20px; background: var(--surface); border-radius: 12px; border: 1px solid var(--border);">
          <p style="margin-bottom: 16px; color: var(--text-3);">📁 Noch keine Ordner</p>
          <button class="btn btn-primary" onclick="DocumentsView.createFolder()">+ New Folder</button>
        </div>
      `;
    } else {
      foldersHtml = `
        <div class="documents-folder-list" style="display: flex; flex-direction: column; gap: 8px;">
          ${rootFolders.map(folder => this._renderFolderItem(folder)).join('')}
        </div>
        <div style="margin-top: 24px;">
          <button class="btn btn-ghost btn-sm" onclick="DocumentsView.createFolder()">+ New Folder</button>
        </div>
      `;
    }
    
    const html = `
      <div class="documents-container" style="padding: 20px; max-width: 800px; margin: 0 auto;">
        <div class="documents-header" style="margin-bottom: 24px;">
          <h2 style="font-size: 1.3rem; font-weight: 700; margin-bottom: 4px;">📁 Documents</h2>
          <p style="font-size: 0.8rem; color: var(--text-3);">Manage your folders and files</p>
        </div>
        
        ${foldersHtml}
      </div>
    `;
    
    document.getElementById('view-container').innerHTML = html;
  },

  _renderFolderItem(folder) {
    const fileCount = AppState.documents.files.filter(f => f.folderId === folder.id).length;
    
    return `
      <div class="documents-folder-item" style="display: flex; align-items: center; justify-content: space-between; padding: 12px 16px; background: var(--surface); border: 1px solid var(--border); border-radius: 8px; cursor: pointer; transition: all 0.2s;" onclick="DocumentsView.openFolder('${folder.id}')">
        <div style="display: flex; align-items: center; gap: 12px;">
          <span style="font-size: 1.3rem;">📁</span>
          <div>
            <div style="font-weight: 500; margin-bottom: 2px;">${Helpers.escapeHtml(folder.name)}</div>
            <div style="font-size: 0.7rem; color: var(--text-3);">${fileCount} Dateien</div>
          </div>
        </div>
        <div style="display: flex; gap: 8px;">
          <button class="icon-btn" onclick="event.stopPropagation(); DocumentsView.renameFolder('${folder.id}')" title="Umbenennen">✎</button>
          <button class="icon-btn danger-hover" onclick="event.stopPropagation(); DocumentsView.deleteFolder('${folder.id}')" title="Löschen">✕</button>
        </div>
      </div>
    `;
  },

  _renderFileItem(file) {
    return `
      <div class="documents-file-item" style="display: flex; align-items: center; justify-content: space-between; padding: 10px 12px; background: var(--surface); border-bottom: 1px solid var(--border);">
        <div style="display: flex; align-items: center; gap: 10px; flex: 1;">
          <span style="font-size: 1rem;">${this._getFileIcon(file.type)}</span>
          <div style="flex: 1;">
            <div style="font-weight: 500; font-size: 0.85rem;">${Helpers.escapeHtml(file.name)}</div>
            <div style="font-size: 0.65rem; color: var(--text-3);">${(file.size / 1024).toFixed(0)} KB • ${new Date(file.uploadedAt).toLocaleDateString()}</div>
          </div>
        </div>
        <div style="display: flex; gap: 6px;">
          <button class="icon-btn" onclick="DocumentsView.downloadFile('${file.id}')" title="Download">⬇️</button>
          <button class="icon-btn danger-hover" onclick="DocumentsView.deleteFile('${file.id}')" title="Löschen">✕</button>
        </div>
      </div>
    `;
  },

  _getFileIcon(type) {
    if (!type) return '📎';
    if (type.startsWith('image/')) return '🖼️';
    if (type.includes('pdf')) return '📄';
    if (type.includes('word') || type.includes('document')) return '📝';
    if (type.includes('sheet') || type.includes('excel')) return '📊';
    return '📎';
  },

  init() {
    if (!AppState.documents) {
      AppState.documents = {
        folders: [],
        files: []
      };
      App.scheduleSave();
    }
  },

  createFolder() {
    const folderName = prompt('Ordner Name:');
    if (!folderName) return;
    
    const newFolder = {
      id: generateId('folder'),
      name: folderName,
      parentId: null,
      createdAt: new Date().toISOString()
    };
    
    AppState.documents.folders.push(newFolder);
    App.scheduleSave();
    this.render();
    Components.toast(`Ordner "${folderName}" erstellt`, 'success');
  },

  openFolder(folderId) {
    this._currentFolder = folderId;
    this._renderFolderContent();
  },

  _renderFolderContent() {
    const folder = AppState.documents.folders.find(f => f.id === this._currentFolder);
    if (!folder) return;
    
    const files = AppState.documents.files.filter(f => f.folderId === this._currentFolder);
    const subfolders = AppState.documents.folders.filter(f => f.parentId === this._currentFolder);
    
    let contentHtml = `
      <div class="documents-container" style="padding: 20px; max-width: 800px; margin: 0 auto;">
        
        <div class="documents-header" style="display: flex; align-items: center; gap: 16px; margin-bottom: 24px;">
          <button class="icon-btn" onclick="DocumentsView.goBack()" title="Zurück">←</button>
          <div>
            <h2 style="font-size: 1.3rem; font-weight: 700; margin-bottom: 4px;">📁 ${Helpers.escapeHtml(folder.name)}</h2>
            <p style="font-size: 0.8rem; color: var(--text-3);">${files.length} Dateien</p>
          </div>
          <div style="margin-left: auto; display: flex; gap: 8px;">
            <button class="btn btn-ghost btn-sm" onclick="DocumentsView.createSubfolder()">+ Neuer Ordner</button>
            <button class="btn btn-primary btn-sm" onclick="DocumentsView.uploadFile()">+ Datei hochladen</button>
          </div>
        </div>
    `;
    
    if (subfolders.length) {
      contentHtml += `
        <div class="documents-subfolders" style="margin-bottom: 24px;">
          <h3 style="font-size: 0.85rem; font-weight: 600; margin-bottom: 12px; color: var(--text-2);">📂 Unterordner</h3>
          <div style="display: flex; flex-direction: column; gap: 8px;">
            ${subfolders.map(sf => `
              <div style="display: flex; align-items: center; justify-content: space-between; padding: 8px 12px; background: var(--surface); border: 1px solid var(--border); border-radius: 6px; cursor: pointer;" onclick="DocumentsView.openFolder('${sf.id}')">
                <div style="display: flex; align-items: center; gap: 10px;">
                  <span>📁</span>
                  <span>${Helpers.escapeHtml(sf.name)}</span>
                </div>
                <button class="icon-btn danger-hover" onclick="event.stopPropagation(); DocumentsView.deleteFolder('${sf.id}')">✕</button>
              </div>
            `).join('')}
          </div>
        </div>
      `;
    }
    
    if (files.length) {
      contentHtml += `
        <div class="documents-files">
          <h3 style="font-size: 0.85rem; font-weight: 600; margin-bottom: 12px; color: var(--text-2);">📄 Dateien</h3>
          <div style="background: var(--surface); border: 1px solid var(--border); border-radius: 8px; overflow: hidden;">
            ${files.map(f => this._renderFileItem(f)).join('')}
          </div>
        </div>
      `;
    } else {
      contentHtml += `
        <div class="documents-empty" style="text-align: center; padding: 40px; background: var(--surface); border-radius: 12px; border: 1px solid var(--border);">
          <p style="color: var(--text-3);">📄 Keine Dateien in diesem Ordner</p>
          <button class="btn btn-primary btn-sm" onclick="DocumentsView.uploadFile()" style="margin-top: 12px;">+ Datei hochladen</button>
        </div>
      `;
    }
    
    contentHtml += `</div>`;
    
    document.getElementById('view-container').innerHTML = contentHtml;
  },

  goBack() {
    this._currentFolder = null;
    this.render();
  },

  createSubfolder() {
    const folderName = prompt('Unterordner Name:');
    if (!folderName) return;
    
    const newFolder = {
      id: generateId('folder'),
      name: folderName,
      parentId: this._currentFolder,
      createdAt: new Date().toISOString()
    };
    
    AppState.documents.folders.push(newFolder);
    App.scheduleSave();
    this._renderFolderContent();
    Components.toast(`Unterordner "${folderName}" erstellt`, 'success');
  },

  uploadFile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.multiple = true;
    input.onchange = async (e) => {
      const files = e.target.files;
      for (const file of files) {
        await this._addFile(file);
      }
    };
    input.click();
  },

  async _addFile(file) {
    const reader = new FileReader();
    return new Promise((resolve, reject) => {
      reader.onload = () => {
        const document = {
          id: generateId('doc'),
          name: file.name,
          size: file.size,
          type: file.type,
          data: reader.result,
          folderId: this._currentFolder,
          uploadedAt: new Date().toISOString()
        };
        
        if (!AppState.documents.files) AppState.documents.files = [];
        AppState.documents.files.push(document);
        App.scheduleSave();
        
        if (this._currentFolder) {
          this._renderFolderContent();
        } else {
          this.render();
        }
        
        Components.toast(`📄 ${file.name} hochgeladen`, 'success');
        resolve(document);
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  },

  downloadFile(fileId) {
    const file = AppState.documents.files.find(f => f.id === fileId);
    if (file && file.data) {
      const link = document.createElement('a');
      link.href = file.data;
      link.download = file.name;
      link.click();
    }
  },

  deleteFile(fileId) {
    Components.confirm('Diese Datei wirklich löschen?', () => {
      AppState.documents.files = AppState.documents.files.filter(f => f.id !== fileId);
      App.scheduleSave();
      if (this._currentFolder) {
        this._renderFolderContent();
      } else {
        this.render();
      }
      Components.toast('Datei gelöscht', 'info');
    });
  },

  deleteFolder(folderId) {
    const folder = AppState.documents.folders.find(f => f.id === folderId);
    if (!folder) return;
    
    const fileCount = AppState.documents.files.filter(f => f.folderId === folderId).length;
    Components.confirm(
      `Ordner "${folder.name}" mit ${fileCount} Datei(en) löschen?`,
      () => {
        AppState.documents.files = AppState.documents.files.filter(f => f.folderId !== folderId);
        AppState.documents.folders = AppState.documents.folders.filter(f => f.id !== folderId && f.parentId !== folderId);
        App.scheduleSave();
        
        if (this._currentFolder === folderId) {
          this.goBack();
        } else if (this._currentFolder) {
          this._renderFolderContent();
        } else {
          this.render();
        }
        Components.toast('Ordner gelöscht', 'info');
      }
    );
  },

  renameFolder(folderId) {
    const folder = AppState.documents.folders.find(f => f.id === folderId);
    if (!folder) return;
    
    const newName = prompt('Neuer Ordnername:', folder.name);
    if (newName && newName.trim()) {
      folder.name = newName.trim();
      App.scheduleSave();
      if (this._currentFolder) {
        this._renderFolderContent();
      } else {
        this.render();
      }
      Components.toast('Ordner umbenannt', 'success');
    }
  }
};

// Export für globale Verfügbarkeit
window.DocumentsView = DocumentsView;