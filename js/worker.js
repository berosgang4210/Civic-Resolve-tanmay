/**
 * Civic-Resolve - Worker Portal Module
 * Worker interface for managing assigned civic issues
 */

(function () {
    'use strict';

    // Store data locally
    let allAssignments = [];
    let selectedIssue = null;
    let workerId = null;
    let realtimeChannel = null;

    /**
     * Initialize worker portal
     */
    async function init() {
        // Get worker session
        const session = getWorkerSession();
        if (!session) {
            window.location.replace('login.html');
            return;
        }

        // Update UI with worker name
        const workerNameEl = document.getElementById('worker-name');
        if (workerNameEl) workerNameEl.textContent = session.name || session.email;

        // Wait for Supabase client
        let client = window.supabaseClient;
        if (!client) {
            await new Promise(resolve => {
                window.addEventListener('supabaseReady', resolve, { once: true });
                setTimeout(resolve, 3000);
            });
            client = window.supabaseClient;
        }

        if (!client) {
            console.error('Supabase not available');
            return;
        }

        // Resolve workerId from workers table using email
        // (session.workerId may be the auth UUID, not the workers table ID)
        try {
            const workerEmail = session.email;
            const { data: workerRecord, error } = await client
                .from('workers')
                .select('id, name')
                .eq('email', workerEmail)
                .single();

            if (error || !workerRecord) {
                // Fallback: try using session.workerId or session.userId
                workerId = session.workerId || session.userId;
                console.warn('Worker record not found by email, using session ID:', workerId);
            } else {
                workerId = workerRecord.id;
                if (workerNameEl) workerNameEl.textContent = workerRecord.name || session.name;
            }
        } catch (e) {
            workerId = session.workerId || session.userId;
        }

        if (!workerId) {
            console.error('Could not resolve workerId');
            return;
        }

        await fetchAssignments();
        initFilters();
        initModal();
        setupRealtimeSubscription();

        // Wire Sign Out button in the panel header
        document.querySelector('[data-testid="button-logout"]')?.addEventListener('click', () => {
            if (window.CivicAuth?.logout) {
                window.CivicAuth.logout();
            } else {
                localStorage.removeItem('civic_resolve_session');
                window.location.replace('login.html');
            }
        });

        // Poll for updates every 30 seconds as backup
        setInterval(fetchAssignments, 30000);
    }


    /**
     * Get worker session from storage
     */
    function getWorkerSession() {
        try {
            const sessionData = localStorage.getItem('civic_resolve_session');
            if (!sessionData) return null;

            const session = JSON.parse(sessionData);
            if (session.role !== 'worker') return null;

            return session;
        } catch (e) {
            return null;
        }
    }

    /**
     * Fetch worker assignments from Supabase
     */
    async function fetchAssignments() {
        try {
            if (!window.supabaseClient) {
                throw new Error('Supabase client not initialized');
            }

            const { data, error } = await window.supabaseClient
                .from('work_assignments')
                .select(`
                    *,
                    issue:issues(*)
                `)
                .eq('worker_id', workerId)
                .order('assigned_at', { ascending: false });

            if (error) {
                console.error('Supabase error details:', error);
                throw new Error(`Database error: ${error.message}`);
            }

            allAssignments = data || [];
            console.log('Fetched assignments:', allAssignments.length);

            // Apply current filters
            applyFilters();

            // Update stats
            updateStats();
            updateNotificationCount();
        } catch (error) {
            console.error('Error fetching assignments:', error);
            const errorMsg = error.message || 'Unknown error';
            showNotification(`Failed to load: ${errorMsg}`, 'error');
        }
    }

    /**
     * Update stats counters
     */
    function updateStats() {
        const counts = {
            assigned: 0,
            progress: 0,
            completed: 0,
            total: 0
        };

        const today = new Date().toDateString();

        allAssignments.forEach(assignment => {
            if (assignment.status === 'assigned') counts.assigned++;
            else if (assignment.status === 'accepted' || assignment.status === 'in-progress') counts.progress++;

            if (assignment.status === 'completed') {
                counts.total++;
                const completedDate = new Date(assignment.completed_at || assignment.updated_at).toDateString();
                if (completedDate === today) counts.completed++;
            }
        });

        setText('stat-count-assigned', counts.assigned);
        setText('stat-count-progress', counts.progress);
        setText('stat-count-completed', counts.completed);
        setText('stat-count-total', counts.total);

        function setText(id, val) {
            const el = document.getElementById(id);
            if (el) el.textContent = val;
        }
    }

    /**
     * Update notification count (new assignments)
     */
    function updateNotificationCount() {
        const newAssignments = allAssignments.filter(a => a.status === 'assigned').length;
        const badge = document.getElementById('notification-count');
        if (badge) {
            badge.textContent = newAssignments;
            badge.style.display = newAssignments > 0 ? 'inline-flex' : 'none';
        }
    }

    /**
     * Apply filters and render table
     */
    function applyFilters() {
        const statusFilter = document.getElementById('filter-status');
        const sortFilter = document.getElementById('filter-sort');

        let filtered = [...allAssignments];

        // Status filter
        const status = statusFilter?.value;
        if (status && status !== 'all') {
            filtered = filtered.filter(a => a.status === status);
        }

        // Sort
        const sort = sortFilter?.value;
        if (sort) {
            filtered = filtered.sort((a, b) => {
                if (sort === 'date-desc') return new Date(b.assigned_at) - new Date(a.assigned_at);
                if (sort === 'date-asc') return new Date(a.assigned_at) - new Date(b.assigned_at);
                if (sort === 'priority') {
                    const priorityOrder = { high: 3, medium: 2, low: 1 };
                    return (priorityOrder[b.issue?.priority] || 0) - (priorityOrder[a.issue?.priority] || 0);
                }
                return 0;
            });
        }

        renderAssignmentsTable(filtered);
    }

    /**
     * Render assignments table
     */
    function renderAssignmentsTable(assignments) {
        const tbody = document.getElementById('assignments-tbody');
        if (!tbody) return;

        tbody.innerHTML = '';

        if (assignments.length === 0) {
            tbody.innerHTML = `
        <tr>
          <td colspan="8" class="empty-cell">No assignments found</td>
        </tr>
      `;
            document.getElementById('table-count').textContent = `Showing 0 assignments`;
            return;
        }

        assignments.forEach((assignment, index) => {
            const issue = assignment.issue;
            if (!issue) return;

            const row = document.createElement('tr');
            row.dataset.id = assignment.id;
            row.dataset.testid = `row-assignment-${index}`;

            const statusClass = getStatusClass(assignment.status);
            const dateStr = formatDate(assignment.assigned_at);
            const priorityClass = getPriorityClass(issue.priority);

            row.innerHTML = `
        <td class="td-id">
          <span class="complaint-id-link">${issue.id.substring(0, 8)}...</span>
        </td>
        <td>
          <span class="complaint-title-preview">${truncate(issue.title, 40)}</span>
        </td>
        <td>
          <span class="category-tag">${formatCategory(issue.category)}</span>
        </td>
        <td>${getLocationDisplay(issue)}</td>
        <td>
          <span class="priority-badge ${priorityClass}">${formatPriority(issue.priority)}</span>
        </td>
        <td>
          <span class="status-badge-admin ${statusClass}">${formatWorkerStatus(assignment.status)}</span>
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
                openIssueModal(assignment);
            });

            row.querySelector('.complaint-id-link').addEventListener('click', () => {
                openIssueModal(assignment);
            });

            tbody.appendChild(row);
        });

        // Update count
        document.getElementById('table-count').textContent =
            `Showing ${assignments.length} of ${allAssignments.length} assignments`;

        // Animate rows
        if (typeof gsap !== 'undefined') {
            gsap.fromTo('tbody tr',
                { opacity: 0, x: -20 },
                { opacity: 1, x: 0, duration: 0.3, stagger: 0.05, ease: 'power2.out' }
            );
        }
    }

    /**
     * Initialize filters
     */
    function initFilters() {
        const statusFilter = document.getElementById('filter-status');
        const sortFilter = document.getElementById('filter-sort');
        const resetBtn = document.getElementById('btn-reset-filters');

        [statusFilter, sortFilter].forEach(el => {
            if (el) el.addEventListener('change', applyFilters);
        });

        if (resetBtn) {
            resetBtn.addEventListener('click', () => {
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
            if (el) el.addEventListener('click', closeModal);
        });

        // Escape key
        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal && !modal.hidden) {
                closeModal();
            }
        });

        // Action buttons
        const btnAccept = document.getElementById('btn-accept');
        const btnStart = document.getElementById('btn-start');
        const btnComplete = document.getElementById('btn-complete');
        const completionForm = document.getElementById('completion-form');

        if (btnAccept) {
            btnAccept.addEventListener('click', () => {
                if (selectedIssue) {
                    updateAssignmentStatus(selectedIssue.id, 'accepted');
                }
            });
        }

        if (btnStart) {
            btnStart.addEventListener('click', () => {
                if (selectedIssue) {
                    updateAssignmentStatus(selectedIssue.id, 'in-progress');
                }
            });
        }

        if (btnComplete) {
            btnComplete.addEventListener('click', () => {
                if (completionForm) completionForm.hidden = false;
            });
        }

        // Cancel completion
        document.getElementById('cancel-complete')?.addEventListener('click', () => {
            completionForm.hidden = true;
            document.getElementById('completion-notes').value = '';
        });

        // Confirm completion
        document.getElementById('confirm-complete')?.addEventListener('click', () => {
            const notes = document.getElementById('completion-notes')?.value;
            if (!notes || notes.trim().length < 10) {
                showNotification('Please provide detailed completion notes (at least 10 characters)', 'warning');
                return;
            }
            if (selectedIssue) {
                updateAssignmentStatus(selectedIssue.id, 'completed', notes);
                completionForm.hidden = true;
            }
        });
    }

    /**
     * Update assignment status via Supabase
     */
    async function updateAssignmentStatus(assignmentId, newStatus, notes = null) {
        try {
            if (!window.supabaseClient) {
                throw new Error('Supabase client not initialized');
            }

            const updates = {
                status: newStatus,
                updated_at: new Date().toISOString()
            };

            if (newStatus === 'accepted') {
                updates.accepted_at = new Date().toISOString();
            } else if (newStatus === 'in-progress') {
                updates.started_at = new Date().toISOString();
            } else if (newStatus === 'completed') {
                updates.completed_at = new Date().toISOString();
                updates.completion_notes = notes || null;
            }

            const { data: updatedAssignmentData, error } = await window.supabaseClient
                .from('work_assignments')
                .update(updates)
                .eq('id', assignmentId)
                .select();

            if (error) throw error;
            const updatedAssignment = updatedAssignmentData && updatedAssignmentData.length > 0 ? updatedAssignmentData[0] : { ...selectedIssue, ...updates };

            // IMPORTANT: Update the issues table status so admin can see it
            const issueUpdates = {
                updated_at: new Date().toISOString()
            };

            if (newStatus === 'accepted') {
                issueUpdates.status = 'in-progress'; // Worker accepted, issue now in progress
                issueUpdates.worker_accepted_at = new Date().toISOString();
            } else if (newStatus === 'in-progress') {
                issueUpdates.status = 'in-progress';
                issueUpdates.worker_started_at = new Date().toISOString();
            } else if (newStatus === 'completed') {
                issueUpdates.status = 'completed'; // This is key! Admin will see "completed" status
                issueUpdates.worker_completed_at = new Date().toISOString();
                issueUpdates.worker_completion_notes = notes || null;
            }

            // Update the issue in the issues table
            const { error: issueError } = await window.supabaseClient
                .from('issues')
                .update(issueUpdates)
                .eq('id', updatedAssignment.issue_id);

            if (issueError) {
                console.error('Failed to update issue status:', issueError);
                // Continue anyway, assignment was updated
            }

            // Add audit log
            await window.supabaseClient
                .from('audit_log')
                .insert({
                    action: capitalize(newStatus),
                    issue_id: updatedAssignment.issue_id,
                    user_id: workerId,
                    details: `Worker ${newStatus === 'completed' ? 'completed' : newStatus} the assignment${notes ? ': ' + notes : ''}`,
                    created_at: new Date().toISOString()
                });

            showNotification(`Assignment ${newStatus}!`, 'success');
            await fetchAssignments();

            // Update modal if still open
            selectedIssue = updatedAssignment;
            updateModalButtons();

        } catch (error) {
            console.error('Update failed:', error);
            showNotification('Update failed', 'error');
        }
    }

    /**
     * Open issue modal
     */
    function openIssueModal(assignment) {
        selectedIssue = assignment;
        const issue = assignment.issue;
        const modal = document.getElementById('issue-modal');
        if (!modal || !issue) return;

        // Populate modal
        document.getElementById('modal-issue-id').textContent = issue.id;
        document.getElementById('modal-issue-title').textContent = issue.title;
        document.getElementById('modal-category').textContent = formatCategory(issue.category);
        document.getElementById('modal-area').textContent = getLocationDisplay(issue);
        document.getElementById('modal-priority').textContent = formatPriority(issue.priority);
        document.getElementById('modal-assigned-date').textContent = formatDate(assignment.assigned_at);
        document.getElementById('modal-description-text').textContent = issue.description;

        // Render submitted photos
        renderModalImages(issue);

        // Location
        const locationText = issue.location?.address || 'No address provided';
        document.getElementById('modal-location-text').textContent = locationText;

        // Status
        const statusEl = document.getElementById('modal-issue-status');
        statusEl.textContent = formatWorkerStatus(assignment.status);
        statusEl.className = 'modal-status ' + getStatusClass(assignment.status);

        // Reset form
        document.getElementById('completion-form').hidden = true;
        document.getElementById('completion-notes').value = '';

        // Update button states
        updateModalButtons();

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
     * Update modal button states based on assignment status
     */
    function updateModalButtons() {
        if (!selectedIssue) return;

        const btnAccept = document.getElementById('btn-accept');
        const btnStart = document.getElementById('btn-start');
        const btnComplete = document.getElementById('btn-complete');

        const status = selectedIssue.status;

        // Accept button: only enabled for 'assigned' status
        if (btnAccept) {
            btnAccept.disabled = status !== 'assigned';
            btnAccept.style.display = status === 'assigned' ? 'flex' : 'none';
        }

        // Start button: only enabled for 'accepted' status
        if (btnStart) {
            btnStart.disabled = status !== 'accepted';
            btnStart.style.display = status === 'accepted' ? 'flex' : 'none';
        }

        // Complete button: only enabled for 'in-progress' status
        if (btnComplete) {
            btnComplete.disabled = status !== 'in-progress';
            btnComplete.style.display = status === 'in-progress' ? 'flex' : 'none';
        }
    }

    /**
     * Setup realtime subscription for assignments
     */
    function setupRealtimeSubscription() {
        if (!window.supabaseClient) {
            console.warn('Supabase client not available for realtime');
            return;
        }

        try {
            // Subscribe to work_assignments table changes for this worker
            realtimeChannel = window.supabaseClient
                .channel('worker-assignments')
                .on(
                    'postgres_changes',
                    {
                        event: '*',
                        schema: 'public',
                        table: 'work_assignments',
                        filter: `worker_id=eq.${workerId}`
                    },
                    (payload) => {
                        console.log('Realtime update:', payload);
                        // Refresh assignments on any change
                        fetchAssignments();

                        // Show notification for new assignments
                        if (payload.eventType === 'INSERT') {
                            showNotification('New assignment received!', 'info');
                        }
                    }
                )
                .subscribe();

            console.log('Realtime subscription active');
        } catch (error) {
            console.error('Failed to setup realtime subscription:', error);
        }
    }

    // Helper functions
    function getStatusClass(status) {
        const classes = {
            assigned: 'status-assigned',
            accepted: 'status-acknowledged',
            'in-progress': 'status-in-progress',
            completed: 'status-resolved',
        };
        return classes[status] || 'status-pending-admin';
    }

    function getPriorityClass(priority) {
        const classes = {
            high: 'priority-high',
            medium: 'priority-medium',
            low: 'priority-low'
        };
        return classes[priority] || 'priority-medium';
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

    function getLocationDisplay(issue) {
        if (!issue) return 'Unknown';
        const loc = issue.location;
        if (loc) {
            const parsed = typeof loc === 'string' ? JSON.parse(loc) : loc;
            if (parsed && parsed.address) return parsed.address;
        }
        return formatArea(issue.area);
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

    function formatWorkerStatus(status) {
        const labels = {
            assigned: 'Assigned',
            accepted: 'Accepted',
            'in-progress': 'In Progress',
            completed: 'Completed'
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

    function capitalize(s) {
        if (!s) return '';
        return s.charAt(0).toUpperCase() + s.slice(1);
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

    // Cleanup on page unload
    window.addEventListener('beforeunload', () => {
        if (realtimeChannel) {
            realtimeChannel.unsubscribe();
        }
    });

})();
