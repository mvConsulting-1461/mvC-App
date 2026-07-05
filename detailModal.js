/* ui/detailModal.js — Task Detail als Modal (mit farbigen Buttons für Status & Priority) */

const DetailModal = {

  _hasChanges: false,
  _currentTaskId: null,
  _originalTask: null,
  _isClosing: false,
  _escHandler: null,

  _getDefaultSubtasks() {
    return [
      { id: generateId('st'), title: '1. Offer to Customer', completed: false, completedDate: null },
      { id: generateId('st'), title: '2. Invoice to Customer', completed: false, completedDate: null },
      { id: generateId('st'), title: '3. Order + Payment Coal', completed: false, completedDate: null },
      { id: generateId('st'), title: '4. Order + Payment Packaging', completed: false, completedDate: null },
      { id: generateId('st'), title: '5. Start Production + QC Reports', completed: false, completedDate: null },
      { id: generateId('st'), title: '6. Container Booking', completed: false, completedDate: null },
      { id: generateId('st'), title: '7. Container Loading', completed: false, completedDate: null },
      { id: generateId('st'), title: '8. Shipping Documents to Customer', completed: false, completedDate: null },
      { id: generateId('st'), title: '9. Follow-up', completed: false, completedDate: null },
      { id: generateId('st'), title: '10. Arrival at Customer', completed: false, completedDate: null }
    ];
  },

  _openPreview(attachment, taskId) {
    let previewContent = '';
    const fileExt = attachment.name.split('.').pop().toLowerCase();
    
    if (attachment.type && attachment.type.startsWith('image/')) {
      previewContent = `
        <div class="preview-image-container">
          <img src="${attachment.data}" class="preview-full-image" alt="${Helpers.escapeHtml(attachment.name)}">
        </div>
      `;
    }
    else if (fileExt === 'pdf') {
      previewContent = `
        <div class="preview-pdf-container">
          <iframe src="${attachment.data}#toolbar=0&navpanes=0" class="preview-pdf-iframe"></iframe>
        </div>
      `;
    }
    else if (fileExt === 'txt' || fileExt === 'csv' || fileExt === 'md' || fileExt === 'json') {
      try {
        const textContent = atob(attachment.data.split(',')[1]);
        previewContent = `
          <div class="preview-text-container">
            <pre class="preview-text-content">${Helpers.escapeHtml(textContent)}</pre>
          </div>
        `;
      } catch(e) {
        previewContent = this._getUnavailablePreview(attachment, taskId);
      }
    }
    else {
      previewContent = this._getUnavailablePreview(attachment, taskId);
    }
    
    const modalBody = `
      <div class="preview-modal preview-modal-large">
        <div class="preview-header">
          <h3>📄 ${Helpers.escapeHtml(attachment.name)}</h3>
          <button class="icon-btn" onclick="Components.closeModal()">✕</button>
        </div>
        <div class="preview-body">
          ${previewContent}
        </div>
      </div>
    `;
    
    Components.modal(`Preview: ${Helpers.escapeHtml(attachment.name)}`, modalBody);
  },

  _getUnavailablePreview(attachment, taskId) {
    return `
      <div class="preview-unavailable">
        <span class="preview-icon-large">📎</span>
        <p>No preview available for this file type.</p>
        <button class="btn btn-primary" onclick="Tasks.downloadAttachment('${attachment.id}', '${taskId}');Components.closeModal()">📥 Download</button>
      </div>
    `;
  },

  open(taskId) {
    this._currentTaskId = taskId;
    this._hasChanges = false;
    this._isClosing = false;
    
    let task = Tasks.getById(taskId);
    if (!task) {
      Components.toast('Task not found', 'error');
      return;
    }
    
    if (!task.destination) task.destination = '';
    if (!task.eta) task.eta = '';
    if (!task.etd) task.etd = '';
    if (!task.blNumber) task.blNumber = '';
    if (!task.containerNr) task.containerNr = '';
    if (!task.sealNr) task.sealNr = '';
    if (!task.weight) task.weight = '';
    if (!task.bookingRef) task.bookingRef = '';
    if (!task.costInfo) task.costInfo = '';
    
    if (!task.subtasks || task.subtasks.length === 0) {
      const defaultSubtasks = this._getDefaultSubtasks();
      Tasks.update(taskId, { 
        subtasks: defaultSubtasks,
        destination: task.destination,
        eta: task.eta,
        etd: task.etd,
        blNumber: task.blNumber
      });
      task = Tasks.getById(taskId);
    }
    
    this._originalTask = JSON.parse(JSON.stringify(task));

    const priCfg = CONFIG.PRIORITIES[task.priority] || CONFIG.PRIORITIES.medium;
    const statusCfg = CONFIG.STATUSES[task.status] || CONFIG.STATUSES.todo;
    
    const completedCount = task.subtasks ? task.subtasks.filter(s => s.completed).length : 0;
    const totalCount = task.subtasks ? task.subtasks.length : 0;
    
    const projectOpts = AppState.projects.map(p =>
      `<option value="${p.id}" ${task.projectId === p.id ? 'selected' : ''}>${Helpers.escapeHtml(p.name)}</option>`
    ).join('');
    
    const statusButtons = Object.entries(CONFIG.STATUSES).map(([k, v]) => `
      <div class="status-option" data-value="${k}" style="padding: 8px 16px; cursor: pointer; transition: background 0.2s;" onmouseover="this.style.backgroundColor='rgba(0,0,0,0.05)'" onmouseout="this.style.backgroundColor='transparent'" onclick="DetailModal._setStatus('${k}')">
        ${I18n.translateStatus(k)}
      </div>
    `).join('');
    
    const priorityButtons = Object.entries(CONFIG.PRIORITIES).map(([k, v]) => `
      <div class="priority-option" data-value="${k}" style="padding: 8px 16px; cursor: pointer; transition: background 0.2s;" onmouseover="this.style.backgroundColor='rgba(0,0,0,0.05)'" onmouseout="this.style.backgroundColor='transparent'" onclick="DetailModal._setPriority('${k}')">
        ${I18n.translatePriority(k)}
      </div>
    `).join('');

    const formatDateValue = (dateValue) => {
      if (!dateValue) return '';
      const d = new Date(dateValue);
      if (isNaN(d.getTime())) return '';
      return dateValue;
    };

    const subtasksHtml = task.subtasks && task.subtasks.length
      ? task.subtasks.map((st, idx) => {
          const dateValue = st.completedDate || '';
          return `
          <div class="detail-subtask-item" data-id="${st.id}">
            <input type="checkbox" class="detail-subtask-cb" data-task-id="${task.id}" data-subtask-id="${st.id}" ${st.completed ? 'checked' : ''} onchange="DetailModal._onSubtaskToggle(this)">
            <span class="detail-subtask-nr">${idx + 1}.</span>
            <input type="text" class="detail-subtask-input" value="${Helpers.escapeHtml(st.title)}" data-task-id="${task.id}" data-subtask-id="${st.id}" onchange="DetailModal._markChanged(); DetailModal._updateSubtaskTitle(this)">
            <input type="date" class="detail-subtask-date" value="${dateValue}" data-task-id="${task.id}" data-subtask-id="${st.id}" onchange="DetailModal._markChanged(); DetailModal._updateSubtaskDate(this)" placeholder="Completed on">
            <button class="icon-btn-subtask" onclick="DetailModal._markChanged(); DetailModal._deleteSubtask('${task.id}', '${st.id}')">✕</button>
          </div>
        `;
        }).join('')
      : '<div class="detail-empty">No subtasks</div>';

    let attachmentsHtml = '';
    if (task.attachments && task.attachments.length) {
      attachmentsHtml = task.attachments.map(att => {
        const fileExt = att.name.split('.').pop().toLowerCase();
        const isPreviewable = (att.type && att.type.startsWith('image/')) || 
                              fileExt === 'pdf' || 
                              fileExt === 'txt' || 
                              fileExt === 'csv' || 
                              fileExt === 'md' || 
                              fileExt === 'json';
        
        let previewButton = '';
        if (isPreviewable) {
          previewButton = `<button class="icon-btn preview-btn" onclick='DetailModal._openPreview(${JSON.stringify(att).replace(/'/g, "&#39;")}, "${task.id}")' title="Preview">👁️</button>`;
        }
        
        return `
          <div class="attachment-item-with-preview" data-id="${att.id}" style="display: flex; align-items: center; gap: 10px; padding: 8px 10px; background: var(--surface); border-radius: 6px; margin-bottom: 6px; border: 1px solid var(--border);">
            <span style="font-size: 1rem;">📎</span>
            <span style="flex: 1; font-size: 0.85rem; color: var(--text-2); word-break: break-all;" title="${Helpers.escapeHtml(att.name)}">${Helpers.escapeHtml(att.name)}</span>
            <span style="font-size: 0.7rem; color: var(--text-3); white-space: nowrap;">${(att.size / 1024).toFixed(0)} KB</span>
            <div style="display: flex; gap: 4px;">
              ${previewButton}
              <button class="icon-btn" onclick="Tasks.downloadAttachment('${att.id}', '${task.id}')" title="Download" style="flex-shrink: 0;">⬇️</button>
              <button class="icon-btn danger-hover" onclick="DetailModal._removeAttachment('${att.id}', '${task.id}')" title="Delete" style="flex-shrink: 0;">✕</button>
            </div>
          </div>
        `;
      }).join('');
    } else {
      attachmentsHtml = '<div class="detail-empty">No attachments</div>';
    }

    // ── SHIPPING STATUS OPTIONS ──
    const shippingStatusOptions = [
      { value: 'inquiry', label: 'INQUIRY', color: '#6B7280' },
      { value: 'booked', label: 'BOOKED', color: '#3B82F6' },
      { value: 'loaded', label: 'LOADED', color: '#F59E0B' },
      { value: 'shipped', label: 'SHIPPED', color: '#10B981' }
    ];

    const shippingStatusHtml = shippingStatusOptions.map(s => `
      <option value="${s.value}" ${task.shippingStatus === s.value ? 'selected' : ''} style="color: ${s.color};">
        ${s.label}
      </option>
    `).join('');

    const currencyOptions = (currentCurrency) => {
      const currencies = [
        { code: 'EUR', symbol: '€' },
        { code: 'USD', symbol: '$' },
        { code: 'IDR', symbol: 'Rp' }
      ];
      return currencies.map(c => `
        <option value="${c.code}" ${currentCurrency === c.code ? 'selected' : ''}>${c.code}</option>
      `).join('');
    };

    const isAdmin = true;

    // ── MODAL BODY ──
    const modalBody = `
      <div class="task-detail-modal">
        
        <!-- Kopfbereich -->
        <div class="detail-header">
          <div class="detail-top-row" style="display: flex; gap: 20px; align-items: flex-end; margin-bottom: 20px;">
            <div style="flex: 2;">
              <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 6px; letter-spacing: 0.04em;">PROJECT NO.</div>
              <input type="text" class="detail-title-input" id="task-title-input" value="${Helpers.escapeHtml(task.title)}" onchange="DetailModal._markChanged()" placeholder="Project No." style="width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 1.1rem; font-weight: 500; height: 46px;" autocomplete="off">
            </div>
            <div style="flex: 1;">
              <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 6px; letter-spacing: 0.04em;">START</div>
              <input type="date" id="task-startdate" class="meta-input" value="${formatDateValue(task.startDate)}" onchange="DetailModal._markChanged()" style="width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 1.1rem; font-weight: 500; height: 46px;" autocomplete="off">
            </div>
            <div style="flex: 1;">
              <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 6px; letter-spacing: 0.04em;">DEADLINE</div>
              <input type="date" id="task-duedate" class="meta-input" value="${formatDateValue(task.dueDate)}" onchange="DetailModal._markChanged()" style="width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 1.1rem; font-weight: 500; height: 46px;" autocomplete="off">
            </div>
            <div class="detail-badges" style="flex-shrink: 0; display: flex; gap: 10px;">
              <div class="status-dropdown-container" style="position: relative;">
                <div id="status-button" class="status-button" onclick="DetailModal._toggleStatusDropdown()" style="background: ${statusCfg.color}; color: white; padding: 10px 18px; border-radius: 24px; font-size: 0.85rem; font-weight: 600; cursor: pointer; display: inline-block;">
                  ${I18n.translateStatus(task.status)}
                </div>
                <div id="status-dropdown" class="status-dropdown" style="position: absolute; top: 100%; right: 0; background: var(--surface); border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); min-width: 140px; z-index: 1000; display: none; overflow: hidden; margin-top: 4px; border: 1px solid var(--border);">
                  ${statusButtons}
                </div>
              </div>
              <div class="priority-dropdown-container" style="position: relative;">
                <div id="priority-button" class="priority-button" onclick="DetailModal._togglePriorityDropdown()" style="background: ${priCfg.color}; color: white; padding: 10px 18px; border-radius: 24px; font-size: 0.85rem; font-weight: 600; cursor: pointer; display: inline-block;">
                  ${I18n.translatePriority(task.priority)}
                </div>
                <div id="priority-dropdown" class="priority-dropdown" style="position: absolute; top: 100%; right: 0; background: var(--surface); border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.15); min-width: 140px; z-index: 1000; display: none; overflow: hidden; margin-top: 4px; border: 1px solid var(--border);">
                  ${priorityButtons}
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- PORTFOLIO + ORDER DETAILS -->
        <div style="display: grid; grid-template-columns: auto 1fr; gap: 16px; margin-bottom: 20px;">
          <div style="min-width: 180px;">
            <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 4px; letter-spacing: 0.04em;">PORTFOLIO</div>
            <select id="task-project-select" class="detail-project-select" onchange="DetailModal._markChanged()" style="width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); height: 46px; font-size: 1.1rem; font-weight: 500;">
              ${projectOpts}
            </select>
          </div>
          <div>
            <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 4px; letter-spacing: 0.04em;">ORDER DETAILS</div>
            <textarea id="task-description" class="detail-description-textarea" rows="2" placeholder="Order details..." onchange="DetailModal._markChanged()" style="width: 100%; padding: 12px 14px; border-radius: 8px; border: 1px solid var(--border); background: var(--surface); color: var(--text); resize: vertical; font-size: 1.1rem; font-weight: 500; line-height: 1.5; min-height: 46px;" autocomplete="off">${task.description ? Helpers.escapeHtml(task.description) : ''}</textarea>
          </div>
        </div>

        <!-- ⭐ 3-SPALTEN: SUBTASKS | FINANCIALS | SHIPPING INFO ⭐ -->
        <div class="detail-three-columns" style="display: grid; grid-template-columns: 1.4fr 1.2fr 1fr; gap: 20px; margin-bottom: 20px;">
          
          <!-- SPALTE 1: SUBTASKS -->
          <div class="detail-col-subtasks" style="background: var(--surface2); border-radius: 8px; padding: 12px; border: 1px solid var(--border); min-height: 200px;">
            <div class="section-header" style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; font-size: 0.75rem; font-weight: 700; color: var(--text-3); border-bottom: 1px solid var(--border); padding-bottom: 6px;">
              <span>SUBTASKS (${completedCount}/${totalCount})</span>
              <button onclick="DetailModal._addSubtask('${task.id}')" style="background: none; border: 1px solid var(--border); border-radius: 4px; padding: 2px 8px; cursor: pointer; font-size: 0.8rem; color: var(--text-2);">+ Add</button>
            </div>
            <div class="subtasks-list" style="display: flex; flex-direction: column; gap: 4px; max-height: 400px; overflow-y: auto; padding-right: 4px;">
              ${subtasksHtml}
            </div>
          </div>

          <!-- SPALTE 2: PAYMENT & FINANCIALS -->
          <div class="detail-col-payment" style="background: var(--surface2); border-radius: 8px; padding: 12px; border: 1px solid var(--border); min-height: 200px;">
            <div class="section-header" style="font-size: 0.75rem; font-weight: 700; color: var(--text-3); margin-bottom: 8px; border-bottom: 1px solid var(--border); padding-bottom: 6px;">
              <span>PAYMENT & FINANCIALS</span>
            </div>
            <div class="payment-fields" style="display: flex; flex-direction: column; gap: 4px; max-height: 400px; overflow-y: auto; padding-right: 4px;">
              <!-- Downpayment -->
              <div class="payment-row" style="background: var(--surface); border-radius: 4px; padding: 4px 6px; border: 1px solid var(--border);">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3); margin-bottom: 2px;">Downpayment</div>
                <div style="display: flex; gap: 3px; flex-wrap: wrap;">
                  <input type="text" id="financial-downpayment-amount" value="${this._formatAmountForDisplay(task.financialData?.downpayment?.amount)}" onchange="DetailModal._markChanged()" placeholder="Amount" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
                  <select id="financial-downpayment-currency" onchange="DetailModal._markChanged()" style="width: 45px; padding: 3px 3px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);">
                    ${currencyOptions(task.financialData?.downpayment?.currency || 'EUR')}
                  </select>
                  <input type="text" id="financial-downpayment-invoice" value="${Helpers.escapeHtml(task.financialData?.downpayment?.invoiceNo || '')}" onchange="DetailModal._markChanged()" placeholder="Invoice" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
                  <input type="date" id="financial-downpayment-date" value="${formatDateValue(task.financialData?.downpayment?.date)}" onchange="DetailModal._markChanged()" style="width: 85px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);" autocomplete="off">
                </div>
              </div>
              <!-- Finalpayment -->
              <div class="payment-row" style="background: var(--surface); border-radius: 4px; padding: 4px 6px; border: 1px solid var(--border);">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3); margin-bottom: 2px;">Finalpayment</div>
                <div style="display: flex; gap: 3px; flex-wrap: wrap;">
                  <input type="text" id="financial-finalpayment-amount" value="${this._formatAmountForDisplay(task.financialData?.finalpayment?.amount)}" onchange="DetailModal._markChanged()" placeholder="Amount" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
                  <select id="financial-finalpayment-currency" onchange="DetailModal._markChanged()" style="width: 45px; padding: 3px 3px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);">
                    ${currencyOptions(task.financialData?.finalpayment?.currency || 'EUR')}
                  </select>
                  <input type="text" id="financial-finalpayment-invoice" value="${Helpers.escapeHtml(task.financialData?.finalpayment?.invoiceNo || '')}" onchange="DetailModal._markChanged()" placeholder="Invoice" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
                  <input type="date" id="financial-finalpayment-date" value="${formatDateValue(task.financialData?.finalpayment?.date)}" onchange="DetailModal._markChanged()" style="width: 85px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);" autocomplete="off">
                </div>
              </div>
              <!-- Packaging -->
              <div class="payment-row" style="background: var(--surface); border-radius: 4px; padding: 4px 6px; border: 1px solid var(--border);">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3); margin-bottom: 2px;">Packaging</div>
                <div style="display: flex; gap: 3px; flex-wrap: wrap;">
                  <input type="text" id="financial-packaging-amount" value="${this._formatAmountForDisplay(task.financialData?.packaging?.amount)}" onchange="DetailModal._markChanged()" placeholder="Amount" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
                  <select id="financial-packaging-currency" onchange="DetailModal._markChanged()" style="width: 45px; padding: 3px 3px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);">
                    ${currencyOptions(task.financialData?.packaging?.currency || 'EUR')}
                  </select>
                  <input type="text" id="financial-packaging-invoice" value="${Helpers.escapeHtml(task.financialData?.packaging?.invoiceNo || '')}" onchange="DetailModal._markChanged()" placeholder="Invoice" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
                  <input type="date" id="financial-packaging-date" value="${formatDateValue(task.financialData?.packaging?.date)}" onchange="DetailModal._markChanged()" style="width: 85px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);" autocomplete="off">
                </div>
              </div>
              <!-- Shipping Costs -->
              <div class="payment-row" style="background: var(--surface); border-radius: 4px; padding: 4px 6px; border: 1px solid var(--border);">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3); margin-bottom: 2px;">Shipping Costs</div>
                <div style="display: flex; gap: 3px; flex-wrap: wrap;">
                  <input type="text" id="financial-shipping-amount" value="${this._formatAmountForDisplay(task.financialData?.shippingCosts?.amount)}" onchange="DetailModal._markChanged()" placeholder="Amount" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
                  <select id="financial-shipping-currency" onchange="DetailModal._markChanged()" style="width: 45px; padding: 3px 3px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);">
                    ${currencyOptions(task.financialData?.shippingCosts?.currency || 'EUR')}
                  </select>
                  <input type="text" id="financial-shipping-invoice" value="${Helpers.escapeHtml(task.financialData?.shippingCosts?.invoiceNo || '')}" onchange="DetailModal._markChanged()" placeholder="Invoice" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
                  <input type="date" id="financial-shipping-date" value="${formatDateValue(task.financialData?.shippingCosts?.date)}" onchange="DetailModal._markChanged()" style="width: 85px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);" autocomplete="off">
                </div>
              </div>
              <!-- Trail Costs -->
              <div class="payment-row" style="background: var(--surface); border-radius: 4px; padding: 4px 6px; border: 1px solid var(--border);">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3); margin-bottom: 2px;">Trail Costs</div>
                <div style="display: flex; gap: 3px; flex-wrap: wrap;">
                  <input type="text" id="financial-trail-amount" value="${this._formatAmountForDisplay(task.financialData?.trailCosts?.amount)}" onchange="DetailModal._markChanged()" placeholder="Amount" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
                  <select id="financial-trail-currency" onchange="DetailModal._markChanged()" style="width: 45px; padding: 3px 3px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);">
                    ${currencyOptions(task.financialData?.trailCosts?.currency || 'EUR')}
                  </select>
                  <input type="text" id="financial-trail-invoice" value="${Helpers.escapeHtml(task.financialData?.trailCosts?.invoiceNo || '')}" onchange="DetailModal._markChanged()" placeholder="Invoice" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
                  <input type="date" id="financial-trail-date" value="${formatDateValue(task.financialData?.trailCosts?.date)}" onchange="DetailModal._markChanged()" style="width: 85px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);" autocomplete="off">
                </div>
              </div>
              <!-- Warehouse -->
              <div class="payment-row" style="background: var(--surface); border-radius: 4px; padding: 4px 6px; border: 1px solid var(--border);">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3); margin-bottom: 2px;">Warehouse</div>
                <div style="display: flex; gap: 3px; flex-wrap: wrap;">
                  <input type="text" id="financial-warehouse-amount" value="${this._formatAmountForDisplay(task.financialData?.warehouse?.amount)}" onchange="DetailModal._markChanged()" placeholder="Amount" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
                  <select id="financial-warehouse-currency" onchange="DetailModal._markChanged()" style="width: 45px; padding: 3px 3px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);">
                    ${currencyOptions(task.financialData?.warehouse?.currency || 'EUR')}
                  </select>
                  <input type="text" id="financial-warehouse-invoice" value="${Helpers.escapeHtml(task.financialData?.warehouse?.invoiceNo || '')}" onchange="DetailModal._markChanged()" placeholder="Invoice" style="flex: 1; min-width: 50px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.7rem; color: var(--text);" autocomplete="off">
                  <input type="date" id="financial-warehouse-date" value="${formatDateValue(task.financialData?.warehouse?.date)}" onchange="DetailModal._markChanged()" style="width: 85px; padding: 3px 5px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.65rem; color: var(--text);" autocomplete="off">
                </div>
              </div>
            </div>
          </div>

          <!-- ⭐ SPALTE 3: SHIPPING INFO (NEUE REIHENFOLGE) ⭐ -->
          <div class="detail-col-shipping" style="background: var(--surface2); border-radius: 8px; padding: 12px; border: 1px solid var(--border); min-height: 200px;">
            <div class="section-header" style="font-size: 0.75rem; font-weight: 700; color: var(--text-3); margin-bottom: 8px; border-bottom: 1px solid var(--border); padding-bottom: 6px;">
              <span>SHIPPING INFO</span>
            </div>
            <div class="shipping-fields" style="display: flex; flex-direction: column; gap: 6px; max-height: 400px; overflow-y: auto; padding-right: 4px;">
              
              <!-- 1. Status -->
              <div style="display: flex; flex-direction: column; gap: 2px;">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">Status</div>
                <select id="detail-shipping-status" onchange="DetailModal._markChanged()" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text); font-weight: 600;">
                  ${shippingStatusHtml}
                </select>
              </div>

              <!-- 2. Cost Info (USD) -->
              <div style="display: flex; flex-direction: column; gap: 2px;">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">Cost Info (USD)</div>
                <input type="text" id="detail-cost-info" value="${Helpers.escapeHtml(task.costInfo || '')}" onchange="DetailModal._markChanged()" placeholder="0.00" autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>

              <!-- 3. Booking Ref. -->
              <div style="display: flex; flex-direction: column; gap: 2px;">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">Booking Ref.</div>
                <input type="text" id="detail-booking-ref" value="${Helpers.escapeHtml(task.bookingRef || '')}" onchange="DetailModal._markChanged()" placeholder="Booking Ref." autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>

              <!-- 4. BL No. -->
              <div style="display: flex; flex-direction: column; gap: 2px;">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">BL No.</div>
                <input type="text" id="detail-bl-number" value="${Helpers.escapeHtml(task.blNumber || '')}" onchange="DetailModal._markChanged()" placeholder="BL No." autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>

              <!-- 5. ETD -->
              <div style="display: flex; flex-direction: column; gap: 2px;">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">ETD</div>
                <input type="date" id="detail-etd" value="${formatDateValue(task.etd)}" onchange="DetailModal._markChanged()" autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>

              <!-- 6. ETA -->
              <div style="display: flex; flex-direction: column; gap: 2px;">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">ETA</div>
                <input type="date" id="detail-eta" value="${formatDateValue(task.eta)}" onchange="DetailModal._markChanged()" autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>

              <!-- 7. Seal No. -->
              <div style="display: flex; flex-direction: column; gap: 2px;">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">Seal No.</div>
                <input type="text" id="detail-seal-nr" value="${Helpers.escapeHtml(task.sealNr || '')}" onchange="DetailModal._markChanged()" placeholder="Seal No." autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>

              <!-- 8. Container No. -->
              <div style="display: flex; flex-direction: column; gap: 2px;">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">Container No.</div>
                <input type="text" id="detail-container-nr" value="${Helpers.escapeHtml(task.containerNr || '')}" onchange="DetailModal._markChanged()" placeholder="Container No." autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>

              <!-- 9. Weight -->
              <div style="display: flex; flex-direction: column; gap: 2px;">
                <div style="font-size: 0.6rem; font-weight: 600; color: var(--text-3);">Weight (kg)</div>
                <input type="number" id="detail-weight" value="${task.weight || ''}" onchange="DetailModal._markChanged()" placeholder="kg" autocomplete="off" style="width: 100%; padding: 4px 6px; border-radius: 3px; border: 1px solid var(--border); background: var(--surface); font-size: 0.75rem; color: var(--text);">
              </div>

            </div>
          </div>
        </div>

        <!-- DOCUMENTS & COMMENTS (unter den 3 Spalten) -->
        <div style="margin-top: 16px; border-top: 1px solid var(--border); padding-top: 16px;">
          <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px;">
            <span style="font-size: 0.75rem; font-weight: 700; color: var(--text-3);">DOCUMENTS</span>
            <button onclick="DetailModal._addAttachment('${task.id}')" style="background: none; border: 1px solid var(--border); border-radius: 4px; padding: 2px 10px; cursor: pointer; font-size: 0.7rem; color: var(--text-2);">+ Add File</button>
          </div>
          <div style="display: flex; flex-direction: column; gap: 4px;">
            ${attachmentsHtml}
          </div>
          <input type="file" id="detail-attachment-input" style="display:none" multiple onchange="DetailModal._handleAttachmentUpload('${task.id}', this)">
          
          <div style="margin-top: 12px;">
            <div style="font-size: 0.7rem; font-weight: 700; color: var(--text-3); margin-bottom: 4px;">COMMENTS</div>
            <textarea id="task-comments-text" class="meta-input" rows="3" placeholder="Internal notes, comments..." onchange="DetailModal._markChanged()" style="resize: vertical; width: 100%; padding: 10px 12px; border-radius: 6px; border: 1px solid var(--border); background: var(--surface); color: var(--text); font-size: 0.9rem; min-height: 60px;" autocomplete="off">${task.commentsText || ''}</textarea>
          </div>
        </div>

        <!-- ACTIONS -->
        <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 16px; padding-top: 14px; border-top: 1px solid var(--border);">
          <button onclick="DetailModal._deleteTask()" style="background: none; border: 1px solid #EF4444; color: #EF4444; padding: 6px 16px; border-radius: 6px; cursor: pointer;">🗑 Delete</button>
          <div style="display: flex; gap: 8px;">
            <button onclick="DetailModal._closeModal()" style="background: none; border: 1px solid var(--border); padding: 6px 16px; border-radius: 6px; cursor: pointer; color: var(--text-2);">Cancel</button>
            <button onclick="DetailModal._saveAndClose()" style="background: #003366; color: white; border: none; padding: 6px 16px; border-radius: 6px; cursor: pointer;">💾 Save</button>
          </div>
        </div>

        <div style="display: flex; justify-content: space-between; margin-top: 12px; padding-top: 10px; font-size: 0.65rem; color: var(--text-3); border-top: 1px solid var(--border);">
          <span>Created: ${Format.date(task.createdAt)}</span>
          <span>Updated: ${Format.date(task.updatedAt)}</span>
        </div>
      </div>
    `;

    Components.modal(`✏️ ${Helpers.escapeHtml(task.title)}`, modalBody);
    
    // Dropdown-Schließen bei Klick außerhalb
    setTimeout(() => {
      document.addEventListener('click', DetailModal._closeDropdowns);
    }, 100);
  },

  _toggleStatusDropdown() {
    const dropdown = document.getElementById('status-dropdown');
    if (dropdown) {
      dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
    }
  },

  _togglePriorityDropdown() {
    const dropdown = document.getElementById('priority-dropdown');
    if (dropdown) {
      dropdown.style.display = dropdown.style.display === 'block' ? 'none' : 'block';
    }
  },

  _closeDropdowns() {
    const statusDropdown = document.getElementById('status-dropdown');
    const priorityDropdown = document.getElementById('priority-dropdown');
    if (statusDropdown) statusDropdown.style.display = 'none';
    if (priorityDropdown) priorityDropdown.style.display = 'none';
  },

  _setStatus(status) {
    const button = document.getElementById('status-button');
    const statusCfg = CONFIG.STATUSES[status];
    if (button && statusCfg) {
      button.textContent = I18n.translateStatus(status);
      button.style.backgroundColor = statusCfg.color;
    }
    this._selectedStatus = status;
    this._markChanged();
    this._closeDropdowns();
  },

  _setPriority(priority) {
    const button = document.getElementById('priority-button');
    const priCfg = CONFIG.PRIORITIES[priority];
    if (button && priCfg) {
      button.textContent = I18n.translatePriority(priority);
      button.style.backgroundColor = priCfg.color;
    }
    this._selectedPriority = priority;
    this._markChanged();
    this._closeDropdowns();
  },

  _closeModal() {
    this._unbindEscHandler();
    document.removeEventListener('click', DetailModal._closeDropdowns);
    Components.closeModal();
  },

  _unbindEscHandler() {
    if (this._escHandler) {
      document.removeEventListener('keydown', this._escHandler);
      this._escHandler = null;
    }
  },

  _markChanged() {
    this._hasChanges = true;
  },

  async _saveAndClose() {
    const taskId = this._currentTaskId;
    if (!taskId) {
      this._closeModal();
      return;
    }
    
    const newTitle = document.getElementById('task-title-input')?.value || '';
    const newDescription = document.getElementById('task-description')?.value || '';
    const newStatus = this._selectedStatus || document.getElementById('status-button')?.textContent || 'todo';
    const newPriority = this._selectedPriority || document.getElementById('priority-button')?.textContent || 'medium';
    const newProjectId = document.getElementById('task-project-select')?.value || null;
    const newStartDate = document.getElementById('task-startdate')?.value || null;
    const newDueDate = document.getElementById('task-duedate')?.value || null;
    const newDestination = document.getElementById('detail-destination')?.value || '';
    const newEtd = document.getElementById('detail-etd')?.value || null;
    const newEta = document.getElementById('detail-eta')?.value || null;
    const newBlNumber = document.getElementById('detail-bl-number')?.value || '';
    const newContainerNr = document.getElementById('detail-container-nr')?.value || '';
    const newSealNr = document.getElementById('detail-seal-nr')?.value || '';
    const newWeight = document.getElementById('detail-weight')?.value || '';
    const newStatusSelect = document.getElementById('detail-status-select')?.value || '';
    const newCommentsText = document.getElementById('task-comments-text')?.value || '';
    
    // Neue Shipping Info Felder
    const newShippingStatus = document.getElementById('detail-shipping-status')?.value || 'inquiry';
    const newCostInfo = document.getElementById('detail-cost-info')?.value || '';
    const newBookingRef = document.getElementById('detail-booking-ref')?.value || '';
    
    let statusKey = 'todo';
    for (const [key, val] of Object.entries(CONFIG.STATUSES)) {
      if (I18n.translateStatus(key) === newStatus) {
        statusKey = key;
        break;
      }
    }
    
    let priorityKey = 'medium';
    for (const [key, val] of Object.entries(CONFIG.PRIORITIES)) {
      if (I18n.translatePriority(key) === newPriority) {
        priorityKey = key;
        break;
      }
    }
    
    const currentTask = Tasks.getById(taskId);
    const newSubtasks = currentTask?.subtasks || [];
    
    const financialData = {
      downpayment: {
        amount: this._parseAmount(document.getElementById('financial-downpayment-amount')?.value),
        currency: document.getElementById('financial-downpayment-currency')?.value || 'EUR',
        date: document.getElementById('financial-downpayment-date')?.value || null,
        invoiceNo: document.getElementById('financial-downpayment-invoice')?.value || ''
      },
      finalpayment: {
        amount: this._parseAmount(document.getElementById('financial-finalpayment-amount')?.value),
        currency: document.getElementById('financial-finalpayment-currency')?.value || 'EUR',
        date: document.getElementById('financial-finalpayment-date')?.value || null,
        invoiceNo: document.getElementById('financial-finalpayment-invoice')?.value || ''
      },
      packaging: {
        amount: this._parseAmount(document.getElementById('financial-packaging-amount')?.value),
        currency: document.getElementById('financial-packaging-currency')?.value || 'EUR',
        date: document.getElementById('financial-packaging-date')?.value || null,
        invoiceNo: document.getElementById('financial-packaging-invoice')?.value || ''
      },
      shippingCosts: {
        amount: this._parseAmount(document.getElementById('financial-shipping-amount')?.value),
        currency: document.getElementById('financial-shipping-currency')?.value || 'EUR',
        date: document.getElementById('financial-shipping-date')?.value || null,
        invoiceNo: document.getElementById('financial-shipping-invoice')?.value || ''
      },
      trailCosts: {
        amount: this._parseAmount(document.getElementById('financial-trail-amount')?.value),
        currency: document.getElementById('financial-trail-currency')?.value || 'EUR',
        date: document.getElementById('financial-trail-date')?.value || null,
        invoiceNo: document.getElementById('financial-trail-invoice')?.value || ''
      },
      warehouse: {
        amount: this._parseAmount(document.getElementById('financial-warehouse-amount')?.value),
        currency: document.getElementById('financial-warehouse-currency')?.value || 'EUR',
        date: document.getElementById('financial-warehouse-date')?.value || null,
        invoiceNo: document.getElementById('financial-warehouse-invoice')?.value || ''
      }
    };
    
    const updateData = {
      title: newTitle,
      description: newDescription,
      status: statusKey,
      priority: priorityKey,
      projectId: newProjectId,
      startDate: newStartDate,
      dueDate: newDueDate,
      subtasks: newSubtasks,
      destination: newDestination,
      etd: newEtd,
      eta: newEta,
      blNumber: newBlNumber,
      containerNr: newContainerNr,
      sealNr: newSealNr,
      weight: newWeight,
      statusSelect: newStatusSelect,
      commentsText: newCommentsText,
      financialData: financialData,
      assignedTo: [],
      // Neue Shipping Info Felder
      shippingStatus: newShippingStatus,
      costInfo: newCostInfo,
      bookingRef: newBookingRef
    };
    
    Tasks.update(taskId, updateData);
    Components.toast('Task saved ✓', 'success');
    this._hasChanges = false;
    this._closeModal();
    Render.refreshView();
  },

  _deleteTask() {
    Components.confirm('Delete this task?', async () => {
      await Tasks.delete(this._currentTaskId);
      this._closeModal();
      Render.refreshView();
      Components.toast('Task deleted', 'info');
    });
  },

  _onSubtaskToggle(checkbox) {
    const taskId = checkbox.dataset.taskId;
    const subtaskId = checkbox.dataset.subtaskId;
    const task = Tasks.getById(taskId);
    
    if (!task || !task.subtasks) return;
    
    const subtask = task.subtasks.find(s => s.id === subtaskId);
    if (!subtask) return;
    
    if (checkbox.checked && !subtask.completedDate) {
      Components.confirm(
        'Please enter a completion date before marking this subtask as done.',
        () => {
          const dateInput = checkbox.closest('.detail-subtask-item')?.querySelector('.detail-subtask-date');
          if (dateInput) {
            dateInput.focus();
            if (dateInput.showPicker) dateInput.showPicker();
          }
          checkbox.checked = false;
        },
        () => {
          checkbox.checked = false;
        }
      );
      return;
    }
    
    if (checkbox.checked && subtask.completedDate) {
      subtask.completed = true;
      Tasks.update(taskId, { subtasks: task.subtasks });
      this._markChanged();
      this.open(taskId);
    }
    else if (!checkbox.checked) {
      subtask.completed = false;
      Tasks.update(taskId, { subtasks: task.subtasks });
      this._markChanged();
      this.open(taskId);
    }
  },

  _updateSubtaskTitle(input) {
    const taskId = input.dataset.taskId;
    const subtaskId = input.dataset.subtaskId;
    const task = Tasks.getById(taskId);
    if (task && task.subtasks) {
      const subtask = task.subtasks.find(s => s.id === subtaskId);
      if (subtask) {
        subtask.title = input.value;
        Tasks.update(taskId, { subtasks: task.subtasks });
      }
    }
  },

  _updateSubtaskDate(input) {
    const taskId = input.dataset.taskId;
    const subtaskId = input.dataset.subtaskId;
    const task = Tasks.getById(taskId);
    if (task && task.subtasks) {
      const subtask = task.subtasks.find(s => s.id === subtaskId);
      if (subtask) {
        subtask.completedDate = input.value;
        Tasks.update(taskId, { subtasks: task.subtasks });
        this._markChanged();
      }
    }
  },

  _addSubtask(taskId) {
    const task = Tasks.getById(taskId);
    if (task) {
      if (!task.subtasks) task.subtasks = [];
      const newNumber = task.subtasks.length + 1;
      task.subtasks.push({
        id: generateId('st'),
        title: `${newNumber}. New Subtask`,
        completed: false,
        completedDate: null
      });
      Tasks.update(taskId, { subtasks: task.subtasks });
      this.open(taskId);
    }
  },

  _deleteSubtask(taskId, subtaskId) {
    const task = Tasks.getById(taskId);
    if (task && task.subtasks) {
      task.subtasks = task.subtasks.filter(s => s.id !== subtaskId);
      task.subtasks.forEach((st, idx) => {
        const titleParts = st.title.split('. ');
        if (titleParts.length > 1) {
          st.title = `${idx + 1}. ${titleParts.slice(1).join('. ')}`;
        }
      });
      Tasks.update(taskId, { subtasks: task.subtasks });
      this.open(taskId);
    }
  },

  _addAttachment(taskId) {
    document.getElementById('detail-attachment-input').click();
  },

  async _handleAttachmentUpload(taskId, input) {
    const files = input.files;
    if (!files || files.length === 0) return;
    
    for (const file of files) {
      if (file.size > 10 * 1024 * 1024) {
        Components.toast(`File ${file.name} is too large (max 10MB)`, 'error');
        continue;
      }
      try {
        await Tasks.addAttachment(taskId, file);
        Components.toast(`✓ ${file.name} added`, 'success');
      } catch (err) {
        Components.toast(`Error with ${file.name}`, 'error');
      }
    }
    input.value = '';
    this.open(taskId);
  },

  async _removeAttachment(attachmentId, taskId) {
    Components.confirm('Remove this file?', async () => {
      await Tasks.removeAttachment(attachmentId, taskId);
      this.open(taskId);
    });
  },

  // ──────────────────────────────────────────────────────────
  // HELFER-FUNKTIONEN FÜR FINANCIALS-FORMATIERUNG
  // ──────────────────────────────────────────────────────────
  _formatAmountForDisplay(value) {
    if (!value && value !== 0) return '';
    let num = typeof value === 'number' ? value : parseFloat(String(value).replace(/[€$\s]/g, '').replace(/\./g, '').replace(',', '.'));
    if (isNaN(num)) return '';
    return num.toLocaleString('de-DE', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  },

  _parseAmount(value) {
    if (!value && value !== 0) return '';
    let cleaned = String(value).replace(/[€$\s]/g, '').replace(/\./g, '').replace(',', '.');
    let num = parseFloat(cleaned);
    return isNaN(num) ? '' : num;
  }

};

// Globale Funktionen für die Buttons
DetailModal._toggleStatusDropdown = () => DetailModal._toggleStatusDropdown();
DetailModal._togglePriorityDropdown = () => DetailModal._togglePriorityDropdown();
DetailModal._setStatus = (status) => DetailModal._setStatus(status);
DetailModal._setPriority = (priority) => DetailModal._setPriority(priority);
DetailModal._closeDropdowns = () => DetailModal._closeDropdowns();