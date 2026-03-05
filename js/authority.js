/**
 * Civic-Resolve - Authority Portal Module
 * Administrative interface for complaint management
 * [UPDATED] Uses real API data via Supabase
 */

(function () {
  'use strict';

  // Store data locally for filtering
  let allIssues = [];
  let selectedIssue = null;
  let charts = { category: null, status: null };
  let workers = []; // Store available workers

  /**
   * Initialize authority portal
   */
  async function init() {
    await fetchIssues();
    await fetchWorkers(); // Load available workers
    renderAuditLog(); // Initial load of audit logs

    initFilters();
    initModal();
    initTableInteractions();

    // Wire Sign Out button in the panel header
    document.querySelector('[data-testid="button-logout"]')?.addEventListener('click', () => {
      if (window.CivicAuth?.logout) {
        window.CivicAuth.logout();
      } else {
        localStorage.removeItem('civic_resolve_session');
        window.location.replace('login.html');
      }
    });

    // Poll for new data every 30 seconds (fallback)
    setInterval(fetchIssues, 30000);
    setInterval(renderAuditLog, 60000);

    // Set up Supabase real-time subscription (instant updates)
    setupRealtime();
  }

  /**
   * Real-time subscription — auto-refreshes issues and audit log on any DB change
   */
  function setupRealtime() {
    const client = window.supabaseClient;
    if (!client) return;

    // Watch issues table
    client
      .channel('authority-issues')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'issues'
      }, async () => {
        await fetchIssues();
      })
      .subscribe();

    // Watch audit_log table
    client
      .channel('authority-audit')
      .on('postgres_changes', {
        event: 'INSERT',
        schema: 'public',
        table: 'audit_log'
      }, async () => {
        await renderAuditLog();
      })
      .subscribe();
  }


  /**
   * Fetch workers from Supabase
   */
  async function fetchWorkers() {
    try {
      if (!window.supabaseClient) {
        console.error('Supabase client not available');
        return;
      }

      const { data, error } = await window.supabaseClient
        .from('workers')
        .select('*')
        .eq('status', 'active')
        .order('name');

      if (error) throw error;

      workers = data || [];
      populateWorkerDropdown();
    } catch (error) {
      console.error('Error fetching workers:', error);
    }
  }

  /**
   * Populate worker dropdown in modal
   */
  function populateWorkerDropdown() {
    const dropdown = document.getElementById('assign-worker');
    if (!dropdown) return;

    // Clear existing options except the first one
    dropdown.innerHTML = '<option value="">Select Worker...</option>';

    workers.forEach(worker => {
      const option = document.createElement('option');
      option.value = worker.id;
      option.textContent = worker.name || worker.email;
      dropdown.appendChild(option);
    });
  }

  /**
   * Fetch issues directly from Supabase (works on both localhost and Vercel)
   */
  async function fetchIssues() {
    try {
      if (!window.supabaseClient) {
        console.error('Supabase client not available');
        showNotification('Database not connected. Please refresh.', 'error');
        return;
      }

      const { data, error } = await window.supabaseClient
        .from('issues')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      allIssues = data || [];

      // Initial render with current filters
      applyFilters();

      // Update charts
      renderCharts();

      // Update stats
      updateStats();

    } catch (error) {
      console.error('Error fetching issues:', error);
      showNotification('Failed to load issues. Retrying...', 'error');
    }
  }

  /**
   * Render charts using Chart.js
   */
  function renderCharts() {
    if (typeof Chart === 'undefined') return;

    // Process data for Category Chart
    const categories = {};
    allIssues.forEach(issue => {
      const cat = formatCategory(issue.category);
      categories[cat] = (categories[cat] || 0) + 1;
    });

    const categoryCtx = document.getElementById('chart-category')?.getContext('2d');
    if (categoryCtx) {
      if (charts.category) charts.category.destroy();

      charts.category = new Chart(categoryCtx, {
        type: 'doughnut',
        data: {
          labels: Object.keys(categories),
          datasets: [{
            data: Object.values(categories),
            backgroundColor: [
              '#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#6366f1'
            ],
            borderWidth: 0
          }]
        },
        options: {
          responsive: true,
          plugins: {
            legend: { position: 'right' }
          }
        }
      });
    }

    // Process data for Status Chart
    const statuses = {};
    allIssues.forEach(issue => {
      const st = formatStatus(issue.status);
      statuses[st] = (statuses[st] || 0) + 1;
    });

    const statusCtx = document.getElementById('chart-status')?.getContext('2d');
    if (statusCtx) {
      if (charts.status) charts.status.destroy();

      charts.status = new Chart(statusCtx, {
        type: 'bar',
        data: {
          labels: Object.keys(statuses),
          datasets: [{
            label: 'Issues',
            data: Object.values(statuses),
            backgroundColor: '#3b82f6',
            borderRadius: 4
          }]
        },
        options: {
          responsive: true,
          scales: {
            y: { beginAtZero: true, ticks: { precision: 0 } }
          },
          plugins: {
            legend: { display: false }
          }
        }
      });
    }
  }

  /**
   * Update stats counters
   */
  function updateStats() {
    const counts = {
      pending: 0,
      progress: 0,
      assigned: 0,
      resolved: 0
    };

    allIssues.forEach(issue => {
      if (issue.status === 'submitted' || issue.status === 'pending') counts.pending++;
      else if (issue.status === 'in-progress' || issue.status === 'progress') counts.progress++;
      else if (issue.status === 'assigned') counts.assigned++;
      else if (issue.status === 'resolved') counts.resolved++;
    });

    setText('stat-count-pending', counts.pending);
    setText('stat-count-progress', counts.progress);
    setText('stat-count-assigned', counts.assigned);
    setText('stat-count-resolved', counts.resolved);

    function setText(id, val) {
      const el = document.getElementById(id);
      if (el) el.textContent = val;
    }
  }

  /**
   * Apply filters and render table
   */
  function applyFilters() {
    const searchInput = document.getElementById('filter-search');
    const categoryFilter = document.getElementById('filter-category');
    const areaFilter = document.getElementById('filter-area');
    const statusFilter = document.getElementById('filter-status');
    const sortFilter = document.getElementById('filter-sort');

    let filtered = [...allIssues];

    // Search
    const search = searchInput?.value.toLowerCase();
    if (search) {
      filtered = filtered.filter(c =>
        (c.id && c.id.toLowerCase().includes(search)) ||
        (c.title && c.title.toLowerCase().includes(search)) ||
        (c.description && c.description.toLowerCase().includes(search)) ||
        (c.location && c.location.address && c.location.address.toLowerCase().includes(search))
      );
    }

    // Category
    const category = categoryFilter?.value;
    if (category && category !== 'all') {
      filtered = filtered.filter(c => c.category === category);
    }

    // Area
    const area = areaFilter?.value;
    if (area && area !== 'all') {
      filtered = filtered.filter(c => c.area === area);
    }

    // Status
    const status = statusFilter?.value;
    if (status && status !== 'all') {
      // Map frontend status filter to backend values if needed
      if (status === 'progress') {
        filtered = filtered.filter(c => c.status === 'in-progress' || c.status === 'progress');
      } else if (status === 'pending') {
        filtered = filtered.filter(c => c.status === 'submitted' || c.status === 'pending');
      } else {
        filtered = filtered.filter(c => c.status === status);
      }
    }

    // Sort
    const sort = sortFilter?.value;
    if (sort) {
      filtered = filtered.sort((a, b) => {
        if (sort === 'date-desc') return new Date(b.created_at || b.reported_date) - new Date(a.created_at || a.reported_date);
        if (sort === 'date-asc') return new Date(a.created_at || a.reported_date) - new Date(b.created_at || b.reported_date);
        return 0;
      });
    }

    renderComplaintsTable(filtered);
  }

  /**
   * Render complaints table
   */
  function renderComplaintsTable(complaints) {
    const tbody = document.getElementById('complaints-tbody');
    if (!tbody) return;

    tbody.innerHTML = '';

    if (complaints.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="empty-cell">No complaints match your filters</td>
        </tr>
      `;
      // Update count
      document.getElementById('table-count').textContent = `Showing 0 of ${allIssues.length} issues`;
      return;
    }

    complaints.forEach((complaint, index) => {
      const row = document.createElement('tr');
      row.dataset.id = complaint.id;
      row.dataset.testid = `row-complaint-${index}`;

      const statusClass = getStatusClass(complaint.status);
      const dateStr = formatDate(complaint.created_at || complaint.reported_date);

      row.innerHTML = `
        <td class="td-checkbox">
          <input type="checkbox" aria-label="Select ${complaint.id}">
        </td>
        <td class="td-id">
          <span class="complaint-id-link">${complaint.id.substring(0, 8)}...</span>
          <span class="complaint-title-preview">${truncate(complaint.title, 30)}</span>
        </td>
        <td>
          <span class="category-tag">${formatCategory(complaint.category)}</span>
        </td>
        <td>${getLocationDisplay(complaint)}</td>
        <td>
          <span class="status-badge-admin ${statusClass}">${formatStatus(complaint.status)}</span>
        </td>
        <td>${dateStr}</td>
        <td class="td-actions">
          <button class="action-btn action-view" title="View Details" data-testid="button-view-${index}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
          </button>
        </td>
      `;

      // Click handler for view
      row.querySelector('.action-view').addEventListener('click', () => {
        openIssueModal(complaint);
      });

      row.querySelector('.complaint-id-link').addEventListener('click', () => {
        openIssueModal(complaint);
      });

      tbody.appendChild(row);
    });

    // Update count
    document.getElementById('table-count').textContent =
      `Showing ${complaints.length} of ${allIssues.length} issues`;

    // Animate rows
    if (typeof gsap !== 'undefined') {
      gsap.fromTo('tbody tr',
        { opacity: 0, x: -20 },
        { opacity: 1, x: 0, duration: 0.3, stagger: 0.05, ease: 'power2.out' }
      );
    }
  }

  /**
   * Render audit log directly from Supabase (works on both localhost and Vercel)
   */
  async function renderAuditLog() {
    const container = document.getElementById('audit-list');
    if (!container) return;

    try {
      if (!window.supabaseClient) return;

      const { data: logs, error } = await window.supabaseClient
        .from('audit_log')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      container.innerHTML = '';

      if (!logs || logs.length === 0) {
        container.innerHTML = '<div class="audit-item"><p>No recent activity</p></div>';
        return;
      }

      logs.forEach((entry) => {
        const item = document.createElement('div');
        item.className = 'audit-item';

        const actionClass = getAuditActionClass(entry.action);
        const timeStr = new Date(entry.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

        item.innerHTML = `
          <div class="audit-item-header">
            <span class="audit-action ${actionClass}">${entry.action}</span>
            <span class="audit-time">${timeStr}</span>
          </div>
          <div class="audit-item-body">
            <span class="audit-issue-id">${entry.issue_id ? entry.issue_id.substring(0, 8) : 'System'}</span>
            <span class="audit-user">by Admin</span>
          </div>
          <p class="audit-note">${entry.details || ''}</p>
        `;

        container.appendChild(item);
      });
    } catch (e) {
      console.error('Error loading audit logs', e);
    }
  }

  /**
   * Initialize filters
   */
  function initFilters() {
    const searchInput = document.getElementById('filter-search');
    const categoryFilter = document.getElementById('filter-category');
    const areaFilter = document.getElementById('filter-area');
    const statusFilter = document.getElementById('filter-status');
    const sortFilter = document.getElementById('filter-sort');
    const resetBtn = document.getElementById('btn-reset-filters');

    // Add event listeners
    [searchInput, categoryFilter, areaFilter, statusFilter, sortFilter].forEach(el => {
      if (el) {
        el.addEventListener('change', applyFilters);
        if (el.type === 'text') {
          el.addEventListener('input', debounce(applyFilters, 300));
        }
      }
    });

    // Reset
    if (resetBtn) {
      resetBtn.addEventListener('click', () => {
        if (searchInput) searchInput.value = '';
        if (categoryFilter) categoryFilter.value = 'all';
        if (areaFilter) areaFilter.value = 'all';
        if (statusFilter) statusFilter.value = 'all';
        if (sortFilter) sortFilter.value = 'date-desc';
        applyFilters();
        showNotification('Filters reset');
      });
    }
  }

  /**
   * Initialize modal
   */
  function initModal() {
    const modal = document.getElementById('issue-modal');
    const closeBtn = document.getElementById('modal-close');
    const overlay = modal?.querySelector('.admin-modal-overlay');

    // Close modal
    [closeBtn, overlay].forEach(el => {
      if (el) {
        el.addEventListener('click', closeModal);
      }
    });

    // Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal && !modal.hidden) {
        closeModal();
      }
    });

    // Action buttons
    const btnAcknowledge = document.getElementById('btn-acknowledge');
    const btnAssignWorker = document.getElementById('btn-assign-worker');
    const btnResolve = document.getElementById('btn-resolve');
    const assignWorkerForm = document.getElementById('assign-worker-form');
    const resolutionForm = document.getElementById('resolution-form');

    if (btnAcknowledge) {
      btnAcknowledge.addEventListener('click', () => {
        if (selectedIssue) {
          updateIssueStatus(selectedIssue.id, 'acknowledged', 'Issue acknowledged by authority');
        }
      });
    }

    if (btnAssignWorker) {
      btnAssignWorker.addEventListener('click', () => {
        if (assignWorkerForm) assignWorkerForm.hidden = false;
        if (resolutionForm) resolutionForm.hidden = true;
      });
    }

    if (btnResolve) {
      btnResolve.addEventListener('click', () => {
        if (resolutionForm) resolutionForm.hidden = false;
        if (assignWorkerForm) assignWorkerForm.hidden = true;
      });
    }

    // Cancel buttons
    document.getElementById('cancel-assign-worker')?.addEventListener('click', () => {
      assignWorkerForm.hidden = true;
    });

    document.getElementById('cancel-resolve')?.addEventListener('click', () => {
      resolutionForm.hidden = true;
    });

    // Confirm assign worker
    document.getElementById('confirm-assign-worker')?.addEventListener('click', async () => {
      const workerId = document.getElementById('assign-worker')?.value;
      if (!workerId) {
        showNotification('Please select a worker', 'warning');
        return;
      }
      if (selectedIssue) {
        await assignIssueToWorker(selectedIssue.id, workerId);
        assignWorkerForm.hidden = true;
      }
    });

    // Confirm resolve
    document.getElementById('confirm-resolve')?.addEventListener('click', () => {
      const notes = document.getElementById('resolution-notes')?.value;
      if (!notes) {
        showNotification('Please enter resolution details', 'warning');
        return;
      }
      if (selectedIssue) {
        updateIssueStatus(selectedIssue.id, 'resolved', `Resolved: ${notes}`);
        closeModal();
      }
    });
  }

  /**
   * Update Issue Status directly via Supabase (works on both localhost and Vercel)
   */
  async function updateIssueStatus(id, newStatus, auditNote, extraData = {}) {
    try {
      if (!window.supabaseClient) throw new Error('Supabase client not available');

      // 1. Update Issue in Supabase
      const { data: updatedIssue, error: updateError } = await window.supabaseClient
        .from('issues')
        .update({
          status: newStatus,
          updated_at: new Date().toISOString(),
          ...extraData
        })
        .eq('id', id)
        .select()
        .single();

      if (updateError) throw updateError;

      // 2. Add Audit Log to Supabase
      await window.supabaseClient
        .from('audit_log')
        .insert({
          action: capitalize(newStatus),
          issue_id: id,
          user_id: 'admin',
          details: auditNote,
          created_at: new Date().toISOString()
        });

      // 3. Refresh Data
      showNotification(`Issue ${newStatus}!`, 'success');
      await fetchIssues();

      selectedIssue = updatedIssue;
      updateModalStatus();

    } catch (error) {
      console.error('Update failed:', error);
      showNotification('Update failed', 'error');
    }
  }

  /**
   * Assign Issue to Worker using Supabase
   */
  async function assignIssueToWorker(issueId, workerId) {
    try {
      if (!window.supabaseClient) {
        throw new Error('Supabase client not available');
      }

      // 1. Create work assignment
      const { data: assignmentData, error: assignError } = await window.supabaseClient
        .from('work_assignments')
        .insert({
          issue_id: issueId,
          worker_id: workerId,
          assigned_by: null, // TODO: use actual admin ID
          status: 'assigned',
          assigned_at: new Date().toISOString()
        })
        .select();

      if (assignError) throw assignError;

      // 2. Update issue status to assigned
      const { data: updatedIssueData, error: updateError } = await window.supabaseClient
        .from('issues')
        .update({
          status: 'assigned',
          assigned_worker_id: workerId,
          updated_at: new Date().toISOString()
        })
        .eq('id', issueId)
        .select();

      if (updateError) throw updateError;

      const updatedIssue = updatedIssueData && updatedIssueData.length > 0 ? updatedIssueData[0] : {
        ...selectedIssue,
        status: 'assigned',
        assigned_worker_id: workerId
      };

      // 3. Add audit log
      const worker = workers.find(w => w.id === workerId);
      const workerName = worker ? worker.name : 'Worker';

      await window.supabaseClient
        .from('audit_log')
        .insert({
          action: 'Assigned',
          issue_id: issueId,
          user_id: 'admin', // TODO: use actual admin ID
          details: `Assigned to ${workerName}`,
          created_at: new Date().toISOString()
        });

      showNotification(`Issue assigned to ${workerName}!`, 'success');
      await fetchIssues(); // Refresh table

      // Update modal state so it shows 'Assigned' natively without closing
      if (selectedIssue && selectedIssue.id === issueId) {
        selectedIssue = updatedIssue;
        updateModalStatus();
      }

    } catch (error) {
      console.error('Worker assignment failed:', error);
      const errDetail = error.message || error.details || JSON.stringify(error);
      showNotification(`Failed to assign worker: ${errDetail}`, 'error');
    }
  }

  function capitalize(s) {
    if (!s) return '';
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  /**
   * Open issue modal
   */
  function openIssueModal(issue) {
    selectedIssue = issue;
    const modal = document.getElementById('issue-modal');
    if (!modal) return;

    // Populate modal
    document.getElementById('modal-issue-id').textContent = issue.id;
    document.getElementById('modal-issue-title').textContent = issue.title;
    document.getElementById('modal-category').textContent = formatCategory(issue.category);
    document.getElementById('modal-area').textContent = getLocationDisplay(issue);
    document.getElementById('modal-priority').textContent = formatPriority(issue.priority);
    document.getElementById('modal-date').textContent = formatDate(issue.created_at || issue.reported_date);
    document.getElementById('modal-description-text').textContent = issue.description;

    // Render submitted photos
    renderModalImages(issue);

    updateModalStatus();

    // Reset forms
    const assignWorkerForm = document.getElementById('assign-worker-form');
    const resolutionForm = document.getElementById('resolution-form');
    if (assignWorkerForm) assignWorkerForm.hidden = true;
    if (resolutionForm) resolutionForm.hidden = true;

    const assignWorkerSelect = document.getElementById('assign-worker');
    if (assignWorkerSelect) assignWorkerSelect.value = issue.assigned_worker_id || '';

    const resolutionNotes = document.getElementById('resolution-notes');
    if (resolutionNotes) resolutionNotes.value = '';

    // Show modal
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    // Animate
    if (typeof gsap !== 'undefined') {
      gsap.fromTo('.admin-modal-content',
        { opacity: 0, scale: 0.95, y: 20 },
        { opacity: 1, scale: 1, y: 0, duration: 0.3, ease: 'power2.out' }
      );
    }
  }

  /**
   * Close modal
   */
  function closeModal() {
    const modal = document.getElementById('issue-modal');
    if (!modal) return;

    if (typeof gsap !== 'undefined') {
      gsap.to('.admin-modal-content', {
        opacity: 0,
        scale: 0.95,
        duration: 0.2,
        onComplete: () => {
          modal.hidden = true;
          document.body.style.overflow = '';
          selectedIssue = null;
        }
      });
    } else {
      modal.hidden = true;
      document.body.style.overflow = '';
      selectedIssue = null;
    }
  }

  /**
   * Update modal status display
   */
  function updateModalStatus() {
    if (!selectedIssue) return;

    const statusEl = document.getElementById('modal-issue-status');
    statusEl.textContent = formatStatus(selectedIssue.status);
    statusEl.className = 'modal-status ' + getStatusClass(selectedIssue.status);

    // Update button states
    const btnAck = document.getElementById('btn-acknowledge');
    const btnAssign = document.getElementById('btn-assign-worker');
    const btnResolve = document.getElementById('btn-resolve');

    // Disable acknowledge if already acknowledged or beyond
    if (btnAck) {
      btnAck.disabled = ['acknowledged', 'assigned', 'in-progress', 'progress', 'completed', 'resolved'].includes(selectedIssue.status);
    }

    // When worker has completed - disable assign, but ENABLE Mark Resolved so admin can publish
    if (btnAssign) {
      btnAssign.disabled = ['resolved', 'completed'].includes(selectedIssue.status);
    }

    if (btnResolve) {
      // Enable resolve for 'completed' (worker done) and for any non-resolved status too
      btnResolve.disabled = selectedIssue.status === 'resolved';
    }

    // Show worker-completion banner if issue is completed pending admin approval
    let banner = document.getElementById('worker-completion-banner');
    if (!banner) {
      banner = document.createElement('div');
      banner.id = 'worker-completion-banner';
      banner.style.cssText = 'background:#d1fae5; border:1px solid #6ee7b7; border-radius:8px; padding:12px 16px; margin-bottom:12px; font-size:0.875rem; color:#065f46; display:flex; align-items:center; gap:8px;';
      banner.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/></svg>
        <span>Worker has completed this task. Click <strong>Mark Resolved</strong> to publish the resolution to citizens.</span>`;
      // Insert before modal-actions-admin
      const actionsDiv = document.querySelector('.modal-actions-admin');
      if (actionsDiv) actionsDiv.before(banner);
    }
    banner.style.display = selectedIssue.status === 'completed' ? 'flex' : 'none';

    // Disable all if resolved
    if (selectedIssue.status === 'resolved') {
      [btnAck, btnAssign, btnResolve].forEach(btn => btn && (btn.disabled = true));
    }
  }

  /**
   * Initialize table interactions
   */
  function initTableInteractions() {
    // Select all checkbox
    const selectAll = document.getElementById('select-all');
    if (selectAll) {
      selectAll.addEventListener('change', function () {
        const checkboxes = document.querySelectorAll('#complaints-tbody input[type="checkbox"]');
        checkboxes.forEach(cb => cb.checked = this.checked);
      });
    }

    // Sortable headers
    document.querySelectorAll('.th-sortable').forEach(th => {
      th.addEventListener('click', function () {
        document.querySelectorAll('.th-sortable').forEach(h => h.classList.remove('sorted'));
        this.classList.add('sorted');
      });
    });
  }

  // Helpers
  function getStatusClass(status) {
    const classes = {
      submitted: 'status-submitted',
      pending: 'status-submitted',
      acknowledged: 'status-acknowledged',
      assigned: 'status-assigned',
      progress: 'status-in-progress',
      'in-progress': 'status-in-progress',
      completed: 'status-completed-admin',
      resolved: 'status-resolved-admin',
      rejected: 'status-rejected'
    };
    return classes[status] || 'status-pending-admin';
  }

  function getAuditActionClass(action) {
    const classes = {
      'Created': 'audit-created',
      'Acknowledged': 'audit-acknowledged',
      'Assigned': 'audit-assigned',
      'Resolved': 'audit-resolved',
      'Escalated': 'audit-escalated'
    };
    return classes[action] || 'audit-default';
  }

  function formatCategory(category) {
    const labels = {
      roads: 'Roads',
      sanitation: 'Sanitation',
      water: 'Water',
      electricity: 'Electricity',
      safety: 'Safety',
      parks: 'Parks',
      signage: 'Signage'
    };
    return labels[category] || category;
  }

  function formatArea(area) {
    if (!area) return 'Unknown';
    const labels = {
      downtown: 'Downtown',
      north: 'North Zone',
      south: 'South Zone',
      east: 'East District',
      west: 'West District',
      central: 'Central'
    };
    return labels[area] || area;
  }

  /**
   * Returns the real address the user selected on the map.
   * Falls back to the zone label if location data is absent.
   */
  function getLocationDisplay(issue) {
    if (!issue) return 'Unknown';
    // Prefer the exact address captured from the map (reverse geocoded)
    const loc = issue.location;
    if (loc) {
      const parsed = typeof loc === 'string' ? JSON.parse(loc) : loc;
      if (parsed && parsed.address) return parsed.address;
    }
    // Fallback to zone label
    return formatArea(issue.area);
  }

  /**
   * Render submitted photos in the modal image gallery.
   * Thumbnails open full-size in a new tab when clicked.
   */
  function renderModalImages(issue) {
    const section = document.getElementById('modal-images-section');
    const grid = document.getElementById('modal-images-grid');
    if (!section || !grid) return;

    grid.innerHTML = '';

    const images = Array.isArray(issue.images) ? issue.images.filter(Boolean) : [];

    if (images.length === 0) {
      section.style.display = 'none';
      return;
    }

    section.style.display = 'block';

    images.forEach((url, i) => {
      const wrapper = document.createElement('div');
      wrapper.style.cssText = 'position:relative; width:90px; height:90px; border-radius:8px; overflow:hidden; border:2px solid #e5e7eb; cursor:pointer; flex-shrink:0; transition:transform .2s, border-color .2s;';
      wrapper.title = 'Click to view full size';

      const img = document.createElement('img');
      img.src = url;
      img.alt = `Issue photo ${i + 1}`;
      img.style.cssText = 'width:100%; height:100%; object-fit:cover; display:block;';
      img.onerror = () => { wrapper.style.display = 'none'; };

      const overlay = document.createElement('div');
      overlay.innerHTML = `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>`;
      overlay.style.cssText = 'position:absolute; inset:0; background:rgba(0,0,0,0.35); display:flex; align-items:center; justify-content:center; opacity:0; transition:opacity .2s;';

      wrapper.addEventListener('mouseenter', () => { overlay.style.opacity = '1'; wrapper.style.transform = 'scale(1.05)'; wrapper.style.borderColor = '#1a56db'; });
      wrapper.addEventListener('mouseleave', () => { overlay.style.opacity = '0'; wrapper.style.transform = ''; wrapper.style.borderColor = '#e5e7eb'; });
      wrapper.addEventListener('click', () => window.open(url, '_blank', 'noopener'));

      wrapper.appendChild(img);
      wrapper.appendChild(overlay);
      grid.appendChild(wrapper);
    });
  }

  function formatStatus(status) {
    const labels = {
      submitted: 'Pending',
      pending: 'Pending',
      acknowledged: 'Acknowledged',
      assigned: 'Assigned',
      'in-progress': 'In Progress',
      progress: 'In Progress',
      completed: 'Work Completed',
      resolved: 'Resolved'
    };
    return labels[status] || status;
  }

  function formatPriority(p) {
    if (!p) return 'Medium';
    return p.charAt(0).toUpperCase() + p.slice(1);
  }

  function formatDate(dateStr) {
    if (!dateStr) return 'N/A';
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return 'N/A';
    return date.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true });
  }

  function truncate(str, len) {
    if (!str) return '';
    return str.length > len ? str.substring(0, len) + '...' : str;
  }

  function debounce(fn, delay) {
    let timeout;
    return function (...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  function showNotification(message, type = 'info') {
    if (window.CivicStatus?.showToast) {
      window.CivicStatus.showToast(message, type);
      return;
    }

    const existing = document.querySelector('.toast-notification');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `toast-notification toast-${type}`;
    toast.textContent = message;
    document.body.appendChild(toast);

    setTimeout(() => toast.remove(), 3000);
  }

  // Initialize when Supabase is ready
  function startApp() {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', init);
    } else {
      init();
    }
  }

  if (window.supabaseClient) {
    startApp();
  } else {
    window.addEventListener('supabaseReady', startApp, { once: true });
    // Fallback just in case event was missed
    setTimeout(startApp, 1500);
  }

})();
