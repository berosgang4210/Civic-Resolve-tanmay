/**
 * Civic-Resolve - Authority Portal Module
 * Administrative interface for complaint management
 */

(function() {
  'use strict';

  // Authority portal mock data
  const authorityData = {
    complaints: [
      {
        id: 'CR-2024-48301',
        title: 'Large pothole causing traffic issues',
        category: 'roads',
        area: 'downtown',
        status: 'pending',
        priority: 'high',
        reportedDate: '2024-01-18',
        sla: { total: 5, elapsed: 1 },
        description: 'Deep pothole on Main Street near the intersection. Multiple vehicles have reported damage.',
        reporter: 'Anonymous'
      },
      {
        id: 'CR-2024-48300',
        title: 'Street light outage on Park Avenue',
        category: 'electricity',
        area: 'north',
        status: 'acknowledged',
        priority: 'medium',
        reportedDate: '2024-01-17',
        sla: { total: 5, elapsed: 2 },
        description: 'Three consecutive street lights not working. Safety concern for pedestrians at night.',
        reporter: 'john.d@email.com',
        acknowledgedBy: 'Jane Smith',
        acknowledgedDate: '2024-01-17'
      },
      {
        id: 'CR-2024-48299',
        title: 'Blocked storm drain causing flooding',
        category: 'water',
        area: 'east',
        status: 'assigned',
        priority: 'critical',
        reportedDate: '2024-01-16',
        sla: { total: 2, elapsed: 1.5 },
        description: 'Storm drain completely blocked with debris. Street floods during any rainfall.',
        reporter: 'shop_owner@business.com',
        assignedTo: 'Crew B - Utilities'
      },
      {
        id: 'CR-2024-48298',
        title: 'Overflowing garbage bins at market',
        category: 'sanitation',
        area: 'central',
        status: 'progress',
        priority: 'medium',
        reportedDate: '2024-01-15',
        sla: { total: 3, elapsed: 2 },
        description: 'Multiple garbage bins overflowing near the central market. Attracting pests.',
        reporter: 'concerned_citizen',
        assignedTo: 'Crew A - Sanitation',
        progressNote: 'Crew dispatched, cleanup in progress'
      },
      {
        id: 'CR-2024-48297',
        title: 'Damaged park bench needs replacement',
        category: 'parks',
        area: 'west',
        status: 'pending',
        priority: 'low',
        reportedDate: '2024-01-14',
        sla: { total: 7, elapsed: 4 },
        description: 'Wooden bench has broken slats and is unsafe for use.',
        reporter: 'park_visitor'
      },
      {
        id: 'CR-2024-48296',
        title: 'Missing stop sign at intersection',
        category: 'signage',
        area: 'south',
        status: 'acknowledged',
        priority: 'high',
        reportedDate: '2024-01-13',
        sla: { total: 3, elapsed: 2.5 },
        description: 'Stop sign knocked down, creating dangerous intersection.',
        reporter: 'driver_safety',
        acknowledgedBy: 'Mike Johnson',
        acknowledgedDate: '2024-01-14'
      },
      {
        id: 'CR-2024-48295',
        title: 'Water main leak on residential street',
        category: 'water',
        area: 'north',
        status: 'progress',
        priority: 'critical',
        reportedDate: '2024-01-12',
        sla: { total: 2, elapsed: 1.8 },
        description: 'Water bubbling up from street. Potential main line damage.',
        reporter: 'resident_123',
        assignedTo: 'Crew C - Emergency',
        progressNote: 'Main shut off, repair in progress'
      },
      {
        id: 'CR-2024-48294',
        title: 'Graffiti on public building',
        category: 'safety',
        area: 'downtown',
        status: 'pending',
        priority: 'low',
        reportedDate: '2024-01-11',
        sla: { total: 10, elapsed: 7 },
        description: 'Large graffiti on side of community center building.',
        reporter: 'Anonymous'
      }
    ],
    
    auditLog: [
      { id: 1, action: 'Resolved', issueId: 'CR-2024-48290', user: 'Jane Smith', timestamp: '2024-01-18 14:32', note: 'Pothole filled and road leveled' },
      { id: 2, action: 'Assigned', issueId: 'CR-2024-48299', user: 'Mike Johnson', timestamp: '2024-01-18 13:15', note: 'Assigned to Crew B - Utilities' },
      { id: 3, action: 'Acknowledged', issueId: 'CR-2024-48300', user: 'Jane Smith', timestamp: '2024-01-17 16:45', note: 'Issue verified and prioritized' },
      { id: 4, action: 'Progress Update', issueId: 'CR-2024-48298', user: 'Crew A', timestamp: '2024-01-17 11:20', note: 'Cleanup 50% complete' },
      { id: 5, action: 'Created', issueId: 'CR-2024-48301', user: 'System', timestamp: '2024-01-18 09:00', note: 'New complaint submitted' },
      { id: 6, action: 'Escalated', issueId: 'CR-2024-48295', user: 'System', timestamp: '2024-01-17 08:00', note: 'SLA at risk - auto escalated' },
      { id: 7, action: 'Resolved', issueId: 'CR-2024-48285', user: 'Mike Johnson', timestamp: '2024-01-16 17:00', note: 'Street light replaced' },
      { id: 8, action: 'Assigned', issueId: 'CR-2024-48295', user: 'Jane Smith', timestamp: '2024-01-13 10:30', note: 'Emergency crew dispatched' }
    ]
  };

  let selectedIssue = null;

  /**
   * Initialize authority portal
   */
  function init() {
    renderComplaintsTable();
    renderAuditLog();
    initFilters();
    initModal();
    initTableInteractions();
    animateStats();
  }

  /**
   * Render complaints table
   */
  function renderComplaintsTable(filteredData = null) {
    const tbody = document.getElementById('complaints-tbody');
    if (!tbody) return;

    const complaints = filteredData || authorityData.complaints;
    tbody.innerHTML = '';

    if (complaints.length === 0) {
      tbody.innerHTML = `
        <tr>
          <td colspan="7" class="empty-cell">No complaints match your filters</td>
        </tr>
      `;
      return;
    }

    complaints.forEach((complaint, index) => {
      const row = document.createElement('tr');
      row.dataset.id = complaint.id;
      row.dataset.testid = `row-complaint-${index}`;
      
      const slaStatus = getSLAStatus(complaint);
      const statusClass = getStatusClass(complaint.status);
      const priorityClass = getPriorityClass(complaint.priority);

      row.innerHTML = `
        <td class="td-checkbox">
          <input type="checkbox" aria-label="Select ${complaint.id}">
        </td>
        <td class="td-id">
          <span class="complaint-id-link">${complaint.id}</span>
          <span class="complaint-title-preview">${truncate(complaint.title, 30)}</span>
        </td>
        <td>
          <span class="category-tag">${formatCategory(complaint.category)}</span>
        </td>
        <td>${formatArea(complaint.area)}</td>
        <td>
          <span class="status-badge-admin ${statusClass}">${formatStatus(complaint.status)}</span>
        </td>
        <td>
          <div class="sla-cell ${slaStatus.class}">
            <div class="sla-mini-bar-admin">
              <div class="sla-mini-fill-admin" style="width: ${slaStatus.percent}%"></div>
            </div>
            <span class="sla-text-admin">${slaStatus.text}</span>
          </div>
        </td>
        <td class="td-actions">
          <button class="action-btn action-view" title="View Details" data-testid="button-view-${index}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
              <circle cx="12" cy="12" r="3"/>
            </svg>
          </button>
          <button class="action-btn action-quick" title="Quick Actions" data-testid="button-quick-${index}">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="1"/>
              <circle cx="19" cy="12" r="1"/>
              <circle cx="5" cy="12" r="1"/>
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
      `Showing ${complaints.length} of ${authorityData.complaints.length} issues`;

    // Animate rows
    if (typeof gsap !== 'undefined') {
      gsap.fromTo('tbody tr',
        { opacity: 0, x: -20 },
        { opacity: 1, x: 0, duration: 0.3, stagger: 0.05, ease: 'power2.out' }
      );
    }
  }

  /**
   * Render audit log
   */
  function renderAuditLog() {
    const container = document.getElementById('audit-list');
    if (!container) return;

    container.innerHTML = '';

    authorityData.auditLog.forEach((entry, index) => {
      const item = document.createElement('div');
      item.className = 'audit-item';
      item.dataset.testid = `audit-entry-${index}`;

      const actionClass = getAuditActionClass(entry.action);

      item.innerHTML = `
        <div class="audit-item-header">
          <span class="audit-action ${actionClass}">${entry.action}</span>
          <span class="audit-time">${formatAuditTime(entry.timestamp)}</span>
        </div>
        <div class="audit-item-body">
          <span class="audit-issue-id">${entry.issueId}</span>
          <span class="audit-user">by ${entry.user}</span>
        </div>
        <p class="audit-note">${entry.note}</p>
      `;

      container.appendChild(item);
    });

    // Animate entries
    if (typeof gsap !== 'undefined') {
      gsap.fromTo('.audit-item',
        { opacity: 0, y: 10 },
        { opacity: 1, y: 0, duration: 0.3, stagger: 0.05, ease: 'power2.out' }
      );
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

    const applyFilters = () => {
      let filtered = [...authorityData.complaints];

      // Search
      const search = searchInput?.value.toLowerCase();
      if (search) {
        filtered = filtered.filter(c => 
          c.id.toLowerCase().includes(search) ||
          c.title.toLowerCase().includes(search) ||
          c.description.toLowerCase().includes(search)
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
        filtered = filtered.filter(c => c.status === status);
      }

      // Sort
      const sort = sortFilter?.value;
      if (sort) {
        filtered = sortComplaints(filtered, sort);
      }

      renderComplaintsTable(filtered);
    };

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
        renderComplaintsTable();
        showNotification('Filters reset');
      });
    }
  }

  /**
   * Sort complaints
   */
  function sortComplaints(complaints, sortBy) {
    return complaints.sort((a, b) => {
      switch (sortBy) {
        case 'date-desc':
          return new Date(b.reportedDate) - new Date(a.reportedDate);
        case 'date-asc':
          return new Date(a.reportedDate) - new Date(b.reportedDate);
        case 'sla-asc':
          const slaA = (a.sla.elapsed / a.sla.total);
          const slaB = (b.sla.elapsed / b.sla.total);
          return slaB - slaA; // More urgent first
        case 'priority-desc':
          const priorities = { critical: 4, high: 3, medium: 2, low: 1 };
          return priorities[b.priority] - priorities[a.priority];
        default:
          return 0;
      }
    });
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
    const btnAssign = document.getElementById('btn-assign');
    const btnResolve = document.getElementById('btn-resolve');
    const assignForm = document.getElementById('assign-form');
    const resolutionForm = document.getElementById('resolution-form');

    if (btnAcknowledge) {
      btnAcknowledge.addEventListener('click', () => {
        if (selectedIssue) {
          simulateAction('Acknowledged', selectedIssue);
          selectedIssue.status = 'acknowledged';
          updateModalStatus();
          addAuditEntry('Acknowledged', selectedIssue.id, 'Issue reviewed and acknowledged');
        }
      });
    }

    if (btnAssign) {
      btnAssign.addEventListener('click', () => {
        if (assignForm) assignForm.hidden = false;
        if (resolutionForm) resolutionForm.hidden = true;
      });
    }

    if (btnResolve) {
      btnResolve.addEventListener('click', () => {
        if (resolutionForm) resolutionForm.hidden = false;
        if (assignForm) assignForm.hidden = true;
      });
    }

    // Cancel buttons
    document.getElementById('cancel-assign')?.addEventListener('click', () => {
      assignForm.hidden = true;
    });

    document.getElementById('cancel-resolve')?.addEventListener('click', () => {
      resolutionForm.hidden = true;
    });

    // Confirm assign
    document.getElementById('confirm-assign')?.addEventListener('click', () => {
      const crew = document.getElementById('assign-crew')?.value;
      if (!crew) {
        showNotification('Please select a crew', 'warning');
        return;
      }
      if (selectedIssue) {
        selectedIssue.status = 'assigned';
        selectedIssue.assignedTo = crew;
        simulateAction('Assigned', selectedIssue);
        updateModalStatus();
        addAuditEntry('Assigned', selectedIssue.id, `Assigned to ${crew}`);
        assignForm.hidden = true;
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
        selectedIssue.status = 'resolved';
        simulateAction('Resolved', selectedIssue);
        addAuditEntry('Resolved', selectedIssue.id, notes);
        closeModal();
        renderComplaintsTable();
      }
    });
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
    document.getElementById('modal-area').textContent = formatArea(issue.area);
    document.getElementById('modal-priority').textContent = issue.priority.charAt(0).toUpperCase() + issue.priority.slice(1);
    document.getElementById('modal-date').textContent = formatDate(issue.reportedDate);
    document.getElementById('modal-description-text').textContent = issue.description;

    updateModalStatus();
    updateModalSLA(issue);

    // Reset forms
    document.getElementById('assign-form').hidden = true;
    document.getElementById('resolution-form').hidden = true;
    document.getElementById('assign-crew').value = '';
    document.getElementById('resolution-notes').value = '';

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
    const btnAssign = document.getElementById('btn-assign');
    const btnResolve = document.getElementById('btn-resolve');

    // Disable acknowledge if already acknowledged or beyond
    if (btnAck) {
      btnAck.disabled = ['acknowledged', 'assigned', 'progress', 'resolved'].includes(selectedIssue.status);
    }

    // Show appropriate buttons based on status
    if (selectedIssue.status === 'resolved') {
      [btnAck, btnAssign, btnResolve].forEach(btn => btn && (btn.disabled = true));
    }
  }

  /**
   * Update modal SLA display
   */
  function updateModalSLA(issue) {
    const slaStatus = getSLAStatus(issue);
    
    const badge = document.getElementById('modal-sla-badge');
    badge.textContent = slaStatus.badgeText;
    badge.className = 'modal-sla-badge ' + slaStatus.class;

    const fill = document.getElementById('modal-sla-fill');
    fill.style.width = slaStatus.percent + '%';
    fill.className = 'modal-sla-fill ' + slaStatus.class;

    document.getElementById('modal-sla-text').textContent = 
      `${issue.sla.elapsed} of ${issue.sla.total} days elapsed`;
  }

  /**
   * Initialize table interactions
   */
  function initTableInteractions() {
    // Select all checkbox
    const selectAll = document.getElementById('select-all');
    if (selectAll) {
      selectAll.addEventListener('change', function() {
        const checkboxes = document.querySelectorAll('#complaints-tbody input[type="checkbox"]');
        checkboxes.forEach(cb => cb.checked = this.checked);
      });
    }

    // Sortable headers
    document.querySelectorAll('.th-sortable').forEach(th => {
      th.addEventListener('click', function() {
        // Visual feedback only for demo
        document.querySelectorAll('.th-sortable').forEach(h => h.classList.remove('sorted'));
        this.classList.add('sorted');
      });
    });
  }

  /**
   * Simulate action with animation
   */
  function simulateAction(action, issue) {
    showNotification(`${action}: ${issue.id}`, 'success');
    renderComplaintsTable();
  }

  /**
   * Add entry to audit log
   */
  function addAuditEntry(action, issueId, note) {
    const entry = {
      id: Date.now(),
      action: action,
      issueId: issueId,
      user: 'John Doe',
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      note: note
    };

    authorityData.auditLog.unshift(entry);
    renderAuditLog();
  }

  /**
   * Animate stats on load
   */
  function animateStats() {
    if (typeof gsap === 'undefined') return;

    // Animate cards
    gsap.fromTo('.admin-stat-card',
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.4, stagger: 0.1, ease: 'power2.out' }
    );

    // Animate counters
    document.querySelectorAll('[data-count]').forEach(el => {
      const target = parseInt(el.dataset.count);
      gsap.to(el, {
        textContent: target,
        duration: 1.5,
        snap: { textContent: 1 },
        ease: 'power1.out',
        delay: 0.3
      });
    });
  }

  // Helper functions
  function getSLAStatus(complaint) {
    const { total, elapsed } = complaint.sla;
    const percent = Math.min(100, (elapsed / total) * 100);
    const remaining = Math.max(0, total - elapsed);

    if (complaint.status === 'resolved') {
      return { class: 'sla-complete', percent: 100, text: 'Complete', badgeText: 'Complete' };
    }
    if (elapsed >= total) {
      return { class: 'sla-overdue', percent: 100, text: 'Overdue', badgeText: 'Overdue' };
    }
    if (percent >= 80) {
      return { class: 'sla-at-risk', percent, text: `${remaining.toFixed(1)}d left`, badgeText: 'At Risk' };
    }
    return { class: 'sla-on-track', percent, text: `${remaining.toFixed(1)}d left`, badgeText: 'On Track' };
  }

  function getStatusClass(status) {
    // Use consistent status classes
    const classes = {
      submitted: 'status-submitted',
      pending: 'status-submitted',
      acknowledged: 'status-acknowledged',
      assigned: 'status-assigned',
      progress: 'status-in-progress',
      'in-progress': 'status-in-progress',
      resolved: 'status-resolved',
      rejected: 'status-rejected'
    };
    return classes[status] || 'status-pending-admin';
  }

  function getPriorityClass(priority) {
    const classes = {
      low: 'priority-low',
      medium: 'priority-medium',
      high: 'priority-high',
      critical: 'priority-critical'
    };
    return classes[priority] || 'priority-medium';
  }

  function getAuditActionClass(action) {
    const classes = {
      'Created': 'audit-created',
      'Acknowledged': 'audit-acknowledged',
      'Assigned': 'audit-assigned',
      'Progress Update': 'audit-progress',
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

  function formatStatus(status) {
    const labels = {
      pending: 'Pending',
      acknowledged: 'Acknowledged',
      assigned: 'Assigned',
      progress: 'In Progress',
      resolved: 'Resolved'
    };
    return labels[status] || status;
  }

  function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  function formatAuditTime(timestamp) {
    const parts = timestamp.split(' ');
    return parts[1] || timestamp;
  }

  function truncate(str, len) {
    return str.length > len ? str.substring(0, len) + '...' : str;
  }

  function debounce(fn, delay) {
    let timeout;
    return function(...args) {
      clearTimeout(timeout);
      timeout = setTimeout(() => fn.apply(this, args), delay);
    };
  }

  function showNotification(message, type = 'info') {
    // Use CivicStatus toast if available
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

    if (typeof gsap !== 'undefined') {
      gsap.fromTo(toast,
        { opacity: 0, y: 20, x: '-50%' },
        { opacity: 1, y: 0, duration: 0.3, ease: 'power2.out' }
      );

      gsap.to(toast, {
        opacity: 0,
        y: -20,
        duration: 0.3,
        delay: 2.5,
        onComplete: () => toast.remove()
      });
    } else {
      setTimeout(() => toast.remove(), 3000);
    }
  }

  // Initialize when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

})();
