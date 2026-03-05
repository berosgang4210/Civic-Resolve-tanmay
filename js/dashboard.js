/**
 * Civic-Resolve - Dashboard Module
 * Citizen dashboard with complaint tracking and satisfaction rating
 */

(function () {
  'use strict';

  // Dashboard mock data (extends mockData.js)
  const dashboardData = {
    stats: {
      total: 12,
      resolved: 9,
      pending: 3,
      avgResolutionDays: 4.2,
      resolvedPercent: 75
    },
    userComplaints: [
      {
        id: 'CR-2024-48291',
        title: 'Large pothole on Main Street',
        category: 'roads',
        status: 'progress',
        priority: 'high',
        location: '123 Main Street, Downtown',
        reportedDate: '2024-01-15',
        sla: { total: 5, elapsed: 3 },
        lifecycle: [
          { step: 'submitted', date: '2024-01-15', completed: true },
          { step: 'acknowledged', date: '2024-01-16', completed: true },
          { step: 'progress', date: '2024-01-17', completed: false, active: true },
          { step: 'resolved', date: null, completed: false }
        ],
        description: 'Deep pothole causing traffic slowdown and potential vehicle damage. Located near the bus stop.'
      },
      {
        id: 'CR-2024-48287',
        title: 'Street light not working at Park Avenue',
        category: 'electricity',
        status: 'open',
        priority: 'medium',
        location: '45 Park Avenue, North Zone',
        reportedDate: '2024-01-17',
        sla: { total: 5, elapsed: 1 },
        lifecycle: [
          { step: 'submitted', date: '2024-01-17', completed: true },
          { step: 'acknowledged', date: null, completed: false },
          { step: 'progress', date: null, completed: false },
          { step: 'resolved', date: null, completed: false }
        ],
        description: 'Street light near the park entrance has been out for over a week.'
      },
      {
        id: 'CR-2024-48283',
        title: 'Overflowing garbage bin at Market Road',
        category: 'sanitation',
        status: 'resolved',
        priority: 'medium',
        location: '78 Market Road, East District',
        reportedDate: '2024-01-10',
        resolvedDate: '2024-01-12',
        sla: { total: 3, elapsed: 2 },
        lifecycle: [
          { step: 'submitted', date: '2024-01-10', completed: true },
          { step: 'acknowledged', date: '2024-01-10', completed: true },
          { step: 'progress', date: '2024-01-11', completed: true },
          { step: 'resolved', date: '2024-01-12', completed: true }
        ],
        description: 'Community garbage bin has been overflowing for 3 days.',
        resolution: 'Bin emptied and area cleaned. Additional collection scheduled.',
        rating: null
      },
      {
        id: 'CR-2024-48280',
        title: 'Water pipe leakage causing flooding',
        category: 'water',
        status: 'progress',
        priority: 'critical',
        location: '92 Lake View Road, South Zone',
        reportedDate: '2024-01-14',
        sla: { total: 2, elapsed: 1.5 },
        lifecycle: [
          { step: 'submitted', date: '2024-01-14', completed: true },
          { step: 'acknowledged', date: '2024-01-14', completed: true },
          { step: 'progress', date: '2024-01-15', completed: false, active: true },
          { step: 'resolved', date: null, completed: false }
        ],
        description: 'Underground water pipe leaking causing water wastage and wet roads.'
      },
      {
        id: 'CR-2024-48275',
        title: 'Broken park bench at Central Park',
        category: 'parks',
        status: 'resolved',
        priority: 'low',
        location: 'Central Park, Main Lawn',
        reportedDate: '2024-01-08',
        resolvedDate: '2024-01-14',
        sla: { total: 7, elapsed: 6 },
        lifecycle: [
          { step: 'submitted', date: '2024-01-08', completed: true },
          { step: 'acknowledged', date: '2024-01-09', completed: true },
          { step: 'progress', date: '2024-01-11', completed: true },
          { step: 'resolved', date: '2024-01-14', completed: true }
        ],
        description: 'Wooden bench is broken and has sharp edges.',
        resolution: 'Bench replaced with new one. Area secured.',
        rating: 4
      },
      {
        id: 'CR-2024-48270',
        title: 'Missing stop sign at intersection',
        category: 'signage',
        status: 'resolved',
        priority: 'high',
        location: 'Corner of 5th Ave and Oak Street',
        reportedDate: '2024-01-05',
        resolvedDate: '2024-01-07',
        sla: { total: 3, elapsed: 2 },
        lifecycle: [
          { step: 'submitted', date: '2024-01-05', completed: true },
          { step: 'acknowledged', date: '2024-01-05', completed: true },
          { step: 'progress', date: '2024-01-06', completed: true },
          { step: 'resolved', date: '2024-01-07', completed: true }
        ],
        description: 'Stop sign at the T-junction has been missing.',
        resolution: 'New stop sign installed.',
        rating: 5
      }
    ]
  };

  let selectedComplaint = null;

  /**
   * Initialize dashboard
   */
  async function init() {
    await loadUserIssues();
    renderComplaints();
    updateSummaryStats();
    initFilters();
    initDetailPanel();
    initStarRating();
    animateSummaryCards();
    initScrollReveal();

    // Set up Supabase real-time subscription for live updates
    setupRealtime();
  }

  /**
   * Real-time subscription — reloads issues automatically when DB changes
   */
  function setupRealtime() {
    const client = window.supabaseClient;
    if (!client) return;

    const session = window.CivicAuth?.getSession?.();
    if (!session?.userId) return;

    client
      .channel('dashboard-issues')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'issues',
        filter: `reported_by=eq.${session.userId}`
      }, async () => {
        // Refresh data silently when any change occurs
        await loadUserIssues();
        renderComplaints();
        updateSummaryStats();
      })
      .subscribe();
  }


  /**
   * Load user issues directly from Supabase (works on both localhost and Vercel)
   */
  async function loadUserIssues() {
    const session = window.CivicAuth?.getSession?.();
    if (!session || !session.userId) {
      console.warn('User not authenticated, showing empty dashboard');
      dashboardData.userComplaints = [];
      return;
    }

    // Wait for supabaseClient to be available
    let client = window.supabaseClient;
    if (!client) {
      console.warn('Supabase client not ready, waiting...');
      await new Promise(resolve => {
        if (window.supabaseClient) return resolve();
        window.addEventListener('supabaseReady', resolve, { once: true });
        setTimeout(resolve, 2000); // fallback timeout
      });
      client = window.supabaseClient;
    }

    if (!client) {
      console.error('Supabase client not available');
      dashboardData.userComplaints = [];
      return;
    }

    try {
      // Query Supabase directly — same as /api/issues?reportedBy=userId does on localhost
      const { data: issues, error } = await client
        .from('issues')
        .select('*')
        .eq('reported_by', session.userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      // Transform database issues to dashboard format (Supabase returns snake_case)
      dashboardData.userComplaints = issues.map(issue => {
        const reportedDate = new Date(issue.reported_date || issue.created_at);
        const resolvedDate = issue.resolved_date ? new Date(issue.resolved_date) : null;
        const now = new Date();

        // Calculate SLA
        const daysSinceReport = Math.floor((now - reportedDate) / (1000 * 60 * 60 * 24));
        const slaTotal = issue.priority === 'critical' ? 2 : issue.priority === 'high' ? 3 : issue.priority === 'medium' ? 5 : 7;
        const slaElapsed = resolvedDate
          ? Math.floor((resolvedDate - reportedDate) / (1000 * 60 * 60 * 24))
          : daysSinceReport;

        // Map status
        let status = issue.status;
        if (status === 'submitted') status = 'open';
        if (status === 'in-progress') status = 'progress';

        // Build lifecycle (use snake_case field names from Supabase)
        const lifecycle = [
          { step: 'submitted', date: reportedDate.toISOString().slice(0, 10), completed: true },
          { step: 'acknowledged', date: issue.acknowledged_date ? new Date(issue.acknowledged_date).toISOString().slice(0, 10) : null, completed: !!issue.acknowledged_date },
          { step: 'progress', date: issue.assigned_date ? new Date(issue.assigned_date).toISOString().slice(0, 10) : null, completed: status === 'progress' || status === 'resolved', active: status === 'progress' },
          { step: 'resolved', date: resolvedDate ? resolvedDate.toISOString().slice(0, 10) : null, completed: status === 'resolved' }
        ];

        return {
          id: issue.id,
          title: issue.title,
          category: issue.category,
          status: status,
          priority: issue.priority,
          location: typeof issue.location === 'object' ? issue.location?.address : issue.location,
          reportedDate: reportedDate.toISOString().slice(0, 10),
          resolvedDate: resolvedDate ? resolvedDate.toISOString().slice(0, 10) : null,
          sla: { total: slaTotal, elapsed: slaElapsed },
          lifecycle: lifecycle,
          description: issue.description,
          // worker_completion_notes is from the worker; admin resolution note is fetched separately
          resolution: issue.worker_completion_notes || null,
          rating: null
        };
      });

      // For resolved issues, also fetch the admin's resolution note from audit_log
      const resolvedIssueIds = dashboardData.userComplaints
        .filter(c => c.status === 'resolved')
        .map(c => c.id);

      if (resolvedIssueIds.length > 0) {
        const { data: auditLogs } = await client
          .from('audit_log')
          .select('issue_id, details, created_at')
          .in('issue_id', resolvedIssueIds)
          .eq('action', 'Resolved')
          .order('created_at', { ascending: false });

        if (auditLogs && auditLogs.length > 0) {
          // Map latest resolution note per issue
          const noteMap = {};
          auditLogs.forEach(log => {
            if (!noteMap[log.issue_id]) {
              // Strip the leading "Resolved: " prefix if present
              noteMap[log.issue_id] = log.details
                ? log.details.replace(/^Resolved:\s*/i, '')
                : null;
            }
          });

          // Apply to matched complaints
          dashboardData.userComplaints.forEach(complaint => {
            if (noteMap[complaint.id]) {
              complaint.resolution = noteMap[complaint.id];
            }
          });
        }
      }

      // Sort by reported date (newest first)
      dashboardData.userComplaints.sort((a, b) => {
        return new Date(b.reportedDate) - new Date(a.reportedDate);
      });
    } catch (err) {
      console.error('Failed to load user issues:', err);
      dashboardData.userComplaints = [];
    }
  }

  /**
   * Update summary statistics based on loaded issues
   */
  function updateSummaryStats() {
    const complaints = dashboardData.userComplaints;
    const total = complaints.length;
    const resolved = complaints.filter(c => c.status === 'resolved').length;
    const pending = complaints.filter(c => c.status !== 'resolved').length;
    const resolvedPercent = total > 0 ? Math.round((resolved / total) * 100) : 0;

    // Calculate average resolution time
    const resolvedIssues = complaints.filter(c => c.status === 'resolved' && c.resolvedDate);
    let avgResolutionDays = 0;
    if (resolvedIssues.length > 0) {
      const totalDays = resolvedIssues.reduce((sum, issue) => {
        const reported = new Date(issue.reportedDate);
        const resolved = new Date(issue.resolvedDate);
        const days = Math.floor((resolved - reported) / (1000 * 60 * 60 * 24));
        return sum + days;
      }, 0);
      avgResolutionDays = totalDays / resolvedIssues.length;
    }

    dashboardData.stats = {
      total: total,
      resolved: resolved,
      pending: pending,
      avgResolutionDays: avgResolutionDays,
      resolvedPercent: resolvedPercent
    };

    // Update UI
    updateSummaryCards();
  }

  /**
   * Update summary cards with real data
   */
  function updateSummaryCards() {
    const stats = dashboardData.stats;

    // Update total complaints
    const totalEl = document.querySelector('[data-testid="card-total-complaints"] [data-count]');
    if (totalEl) {
      totalEl.dataset.count = stats.total;
      totalEl.textContent = stats.total;
    }

    // Update resolved rate
    const resolvedEl = document.querySelector('[data-testid="card-resolved-rate"] [data-count]');
    if (resolvedEl) {
      resolvedEl.dataset.count = stats.resolvedPercent;
      resolvedEl.textContent = stats.resolvedPercent;
    }
    const progressBar = document.querySelector('[data-testid="card-resolved-rate"] .progress-bar');
    if (progressBar) {
      progressBar.style.setProperty('--progress', `${stats.resolvedPercent}%`);
    }

    // Update avg resolution
    const avgEl = document.querySelector('[data-testid="card-avg-resolution"] [data-count]');
    if (avgEl) {
      avgEl.dataset.count = Math.floor(stats.avgResolutionDays);
      avgEl.textContent = Math.floor(stats.avgResolutionDays);
    }

    // Update pending
    const pendingEl = document.querySelector('[data-testid="card-pending"] [data-count]');
    if (pendingEl) {
      pendingEl.dataset.count = stats.pending;
      pendingEl.textContent = stats.pending;
    }
  }

  /**
   * Render complaint cards
   */
  function renderComplaints(filter = 'all') {
    const container = document.getElementById('complaints-list');
    if (!container) return;

    const complaints = filter === 'all'
      ? dashboardData.userComplaints
      : dashboardData.userComplaints.filter(c => c.status === filter);

    container.innerHTML = '';

    if (complaints.length === 0) {
      container.innerHTML = `
        <div class="empty-state">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2"/>
            <rect x="9" y="3" width="6" height="4" rx="1"/>
          </svg>
          <p>No complaints found</p>
        </div>
      `;
      return;
    }

    complaints.forEach((complaint, index) => {
      const card = createComplaintCard(complaint, index);
      container.appendChild(card);
    });

    // Animate cards
    if (typeof gsap !== 'undefined') {
      gsap.fromTo('.complaint-card',
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.4, stagger: 0.1, ease: 'power2.out' }
      );
    }
  }

  /**
   * Create complaint card element
   */
  function createComplaintCard(complaint, index) {
    const card = document.createElement('div');
    card.className = 'complaint-card';
    card.dataset.id = complaint.id;
    card.dataset.testid = `card-complaint-${index}`;

    const statusClass = getStatusClass(complaint.status);
    const statusLabel = getStatusLabel(complaint.status);
    const slaStatus = getSLAStatus(complaint);
    const categoryIcon = getCategoryIcon(complaint.category);

    card.innerHTML = `
      <div class="complaint-card-header">
        <div class="complaint-category">
          ${categoryIcon}
          <span>${formatCategory(complaint.category)}</span>
        </div>
        <span class="status-badge ${statusClass}">${statusLabel}</span>
      </div>
      
      <h3 class="complaint-title">${complaint.title}</h3>
      
      <div class="complaint-meta">
        <span class="complaint-id">${complaint.id}</span>
        <span class="complaint-date">Reported ${formatDate(complaint.reportedDate)}</span>
      </div>
      
      <div class="complaint-footer">
        <div class="sla-mini ${slaStatus.class}">
          <div class="sla-mini-bar">
            <div class="sla-mini-fill" style="width: ${slaStatus.percent}%"></div>
          </div>
          <span class="sla-mini-text">${slaStatus.text}</span>
        </div>
        <button class="btn btn-sm btn-view" data-testid="button-view-${index}">View Details</button>
      </div>
    `;

    // Click handler
    card.querySelector('.btn-view').addEventListener('click', () => {
      showComplaintDetail(complaint);
    });

    return card;
  }

  /**
   * Initialize filter functionality
   */
  function initFilters() {
    const filterSelect = document.getElementById('complaint-filter');
    if (!filterSelect) return;

    filterSelect.addEventListener('change', function () {
      renderComplaints(this.value);
    });
  }

  /**
   * Initialize detail panel
   */
  function initDetailPanel() {
    const closeBtn = document.getElementById('close-detail');
    if (closeBtn) {
      closeBtn.addEventListener('click', hideDetailPanel);
    }

    const subscribeBtn = document.getElementById('btn-subscribe');
    if (subscribeBtn) {
      subscribeBtn.addEventListener('click', function () {
        this.classList.toggle('subscribed');
        if (this.classList.contains('subscribed')) {
          this.textContent = 'Subscribed';
          showNotification('You will receive updates for this issue');
        } else {
          this.textContent = 'Get Updates';
        }
      });
    }
  }

  /**
   * Show complaint detail
   */
  function showComplaintDetail(complaint) {
    selectedComplaint = complaint;
    const panel = document.getElementById('complaint-detail');
    if (!panel) return;

    // Update content
    document.getElementById('selected-title').textContent = complaint.title;
    document.getElementById('selected-id').textContent = complaint.id;
    document.getElementById('selected-description').textContent = complaint.description;

    // Update lifecycle
    updateLifecycle(complaint.lifecycle);

    // Update SLA
    updateSLAIndicator(complaint);

    // Show/hide resolution section
    const resolutionSection = document.getElementById('resolution-section');
    if (complaint.status === 'resolved') {
      resolutionSection.hidden = false;
      const noteEl = document.getElementById('resolution-note');
      if (noteEl) {
        noteEl.textContent = complaint.resolution ||
          'This issue has been resolved by the civic authority. Thank you for reporting it!';
      }
      // Update star rating display
      updateStarDisplay(complaint.rating || 0);
    } else {
      resolutionSection.hidden = true;
    }

    // Show panel
    panel.hidden = false;

    // Animate
    if (typeof gsap !== 'undefined') {
      gsap.fromTo(panel,
        { opacity: 0, y: 30 },
        { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }
      );

      // Animate lifecycle steps
      gsap.fromTo('.lifecycle-step',
        { opacity: 0, scale: 0.8 },
        { opacity: 1, scale: 1, duration: 0.3, stagger: 0.1, delay: 0.2 }
      );
    }

    // Scroll to panel
    panel.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // Update "View on Map" link so it jumps to the exact issue on the map
    const viewOnMapLink = document.querySelector('.detail-actions a[href="map.html"]');
    if (viewOnMapLink && complaint) {
      viewOnMapLink.href = `map.html?issue=${encodeURIComponent(complaint.id)}`;
    }
  }

  /**
   * Hide detail panel
   */
  function hideDetailPanel() {
    const panel = document.getElementById('complaint-detail');
    if (!panel) return;

    if (typeof gsap !== 'undefined') {
      gsap.to(panel, {
        opacity: 0,
        y: 20,
        duration: 0.3,
        onComplete: () => {
          panel.hidden = true;
        }
      });
    } else {
      panel.hidden = true;
    }

    selectedComplaint = null;
  }

  /**
   * Update lifecycle tracker
   */
  function updateLifecycle(lifecycle) {
    const container = document.getElementById('lifecycle-steps');
    if (!container) return;

    const stepLabels = ['Submitted', 'Acknowledged', 'In Progress', 'Resolved'];

    container.innerHTML = '';

    lifecycle.forEach((item, index) => {
      // Create step
      const step = document.createElement('div');
      step.className = 'lifecycle-step';
      step.dataset.step = item.step;

      if (item.completed) step.classList.add('completed');
      if (item.active) step.classList.add('active');

      step.innerHTML = `
        <div class="lifecycle-icon">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            ${item.completed ? '<path d="M9 12l2 2 4-4"/>' : '<circle cx="12" cy="12" r="3"/>'}
          </svg>
        </div>
        <span class="lifecycle-label">${stepLabels[index]}</span>
        <span class="lifecycle-date">${item.date ? formatDate(item.date) : '--'}</span>
      `;

      container.appendChild(step);

      // Add connector (except after last)
      if (index < lifecycle.length - 1) {
        const connector = document.createElement('div');
        connector.className = 'lifecycle-connector';
        if (item.completed) connector.classList.add('completed');
        if (item.active) connector.classList.add('active');
        container.appendChild(connector);
      }
    });
  }

  /**
   * Update SLA indicator
   */
  function updateSLAIndicator(complaint) {
    const slaIndicator = document.getElementById('sla-indicator');
    if (!slaIndicator || complaint.status === 'resolved') {
      if (slaIndicator) slaIndicator.hidden = true;
      return;
    }

    slaIndicator.hidden = false;

    const { total, elapsed } = complaint.sla;
    const remaining = Math.max(0, total - elapsed);
    const percent = Math.min(100, (elapsed / total) * 100);
    const isOverdue = elapsed >= total;
    const isAtRisk = percent >= 80;

    // Update badge
    const badge = document.getElementById('sla-badge');
    badge.className = 'sla-badge';
    if (isOverdue) {
      badge.classList.add('sla-overdue');
      badge.textContent = 'Overdue';
    } else if (isAtRisk) {
      badge.classList.add('sla-at-risk');
      badge.textContent = 'At Risk';
    } else {
      badge.classList.add('sla-on-track');
      badge.textContent = 'On Track';
    }

    // Update progress bar
    const fill = document.getElementById('sla-fill');
    fill.style.width = `${percent}%`;
    fill.className = 'sla-fill';
    if (isOverdue) fill.classList.add('overdue');
    else if (isAtRisk) fill.classList.add('at-risk');

    // Update text
    document.getElementById('sla-elapsed').textContent = `${elapsed} of ${total} days`;
    document.getElementById('sla-remaining').textContent = remaining > 0
      ? `${remaining} day${remaining !== 1 ? 's' : ''} remaining`
      : 'SLA exceeded';
  }

  /**
   * Initialize star rating
   */
  function initStarRating() {
    const container = document.getElementById('star-rating');
    if (!container) return;

    const stars = container.querySelectorAll('.star-btn');
    let currentRating = 0;

    stars.forEach(star => {
      star.addEventListener('click', function () {
        currentRating = parseInt(this.dataset.rating);
        updateStarDisplay(currentRating);

        // Animate
        if (typeof gsap !== 'undefined') {
          gsap.fromTo(this,
            { scale: 1.3 },
            { scale: 1, duration: 0.3, ease: 'back.out(2)' }
          );
        }
      });

      star.addEventListener('mouseenter', function () {
        const rating = parseInt(this.dataset.rating);
        highlightStars(rating);
      });

      star.addEventListener('mouseleave', function () {
        updateStarDisplay(currentRating);
      });
    });

    // Submit rating
    const submitBtn = document.getElementById('submit-rating');
    if (submitBtn) {
      submitBtn.addEventListener('click', function () {
        if (currentRating === 0) {
          showNotification('Please select a rating', 'warning');
          return;
        }

        // Simulate submission
        this.disabled = true;
        this.textContent = 'Submitting...';

        setTimeout(() => {
          showNotification('Thank you for your feedback!', 'success');
          this.textContent = 'Rating Submitted';

          if (selectedComplaint) {
            selectedComplaint.rating = currentRating;
          }
        }, 1000);
      });
    }
  }

  /**
   * Update star display
   */
  function updateStarDisplay(rating) {
    const stars = document.querySelectorAll('.star-btn');
    stars.forEach(star => {
      const starRating = parseInt(star.dataset.rating);
      if (starRating <= rating) {
        star.classList.add('filled');
      } else {
        star.classList.remove('filled');
      }
    });
  }

  /**
   * Highlight stars on hover
   */
  function highlightStars(rating) {
    const stars = document.querySelectorAll('.star-btn');
    stars.forEach(star => {
      const starRating = parseInt(star.dataset.rating);
      if (starRating <= rating) {
        star.classList.add('hovered');
      } else {
        star.classList.remove('hovered');
      }
    });
  }

  /**
   * Animate summary cards on load
   */
  function animateSummaryCards() {
    if (typeof gsap === 'undefined') return;

    // Animate cards
    gsap.fromTo('.summary-card',
      { opacity: 0, y: 30, scale: 0.95 },
      {
        opacity: 1,
        y: 0,
        scale: 1,
        duration: 0.5,
        stagger: 0.1,
        ease: 'power2.out',
        delay: 0.2
      }
    );

    // Animate counters
    document.querySelectorAll('[data-count]').forEach(el => {
      const target = parseInt(el.dataset.count || 0);
      gsap.to(el, {
        textContent: target,
        duration: 1.5,
        snap: { textContent: 1 },
        ease: 'power1.out',
        delay: 0.5
      });
    });

    // Animate progress bar
    const progressBar = document.querySelector('.progress-bar');
    if (progressBar) {
      const progress = progressBar.style.getPropertyValue('--progress') || '0%';
      gsap.fromTo(progressBar,
        { width: 0 },
        { width: progress, duration: 1, ease: 'power2.out', delay: 1 }
      );
    }
  }

  /**
   * Scroll reveal animation
   */
  function initScrollReveal() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('.dashboard-section[data-scroll-reveal]').forEach(section => {
      gsap.fromTo(section,
        { opacity: 0, y: 30 },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: section,
            start: 'top 85%',
            once: true
          }
        }
      );
    });
  }

  // Helper functions
  function getStatusClass(status) {
    const classes = {
      open: 'status-pending',
      progress: 'status-progress',
      resolved: 'status-resolved'
    };
    return classes[status] || 'status-pending';
  }

  function getStatusLabel(status) {
    // Use CivicStatus if available for consistent labels
    if (window.CivicStatus) {
      return window.CivicStatus.getLabel(status);
    }
    const labels = {
      submitted: 'Submitted',
      acknowledged: 'Acknowledged',
      open: 'Submitted',
      progress: 'In Progress',
      'in-progress': 'In Progress',
      resolved: 'Resolved',
      rejected: 'Rejected'
    };
    return labels[status] || status;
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

  function getCategoryIcon(category) {
    const icons = {
      roads: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 20l-5.447-2.724A1 1 0 013 16.382V5.618a1 1 0 011.447-.894L9 7m0 13l6-3m-6 3V7m6 10l5.447 2.724A1 1 0 0021 18.382V7.618a1 1 0 00-.553-.894L15 4m0 13V4m0 0L9 7"/></svg>',
      sanitation: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg>',
      water: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 2.69l5.66 5.66a8 8 0 11-11.31 0z"/></svg>',
      electricity: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M13 10V3L4 14h7v7l9-11h-7z"/></svg>',
      safety: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z"/></svg>',
      parks: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><path d="M12 22V12m0-4l4 4m-4-4l-4 4m4-8V3"/><path d="M5 12c0-3 2-5 5-6m4 6c0-3-2-5-5-6"/></svg>',
      signage: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/></svg>'
    };
    return icons[category] || icons.roads;
  }

  function getSLAStatus(complaint) {
    if (complaint.status === 'resolved') {
      return { class: 'sla-complete', percent: 100, text: 'Completed' };
    }

    const { total, elapsed } = complaint.sla;
    const percent = Math.min(100, (elapsed / total) * 100);
    const remaining = Math.max(0, total - elapsed);

    if (elapsed >= total) {
      return { class: 'sla-overdue', percent: 100, text: 'Overdue' };
    } else if (percent >= 80) {
      return { class: 'sla-at-risk', percent, text: `${remaining}d left` };
    } else {
      return { class: 'sla-on-track', percent, text: `${remaining}d left` };
    }
  }

  function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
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
        delay: 3,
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
