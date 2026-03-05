/**
 * Civic-Resolve - Map Module
 * Interactive map with Leaflet, marker clustering, and issue details
 */

(function () {
  'use strict';

  // Map instance and layers
  let map = null;
  let markerClusterGroup = null;
  let markers = [];
  let realtimeSubscription = null;

  // Promise that resolves when the first marker load is complete
  // (used by focusIssueFromQuery to wait before trying to highlight a marker)
  let markersReadyResolve = null;
  let markersReadyPromise = new Promise(resolve => { markersReadyResolve = resolve; });

  // Map configuration
  const mapConfig = {
    container: 'map',
    defaultCenter: [28.6139, 77.2090], // Delhi coordinates
    defaultZoom: 14,
    minZoom: 12,
    maxZoom: 18
  };

  // City coordinates for switching
  const cityCoordinates = {
    delhi: { center: [28.6139, 77.2090], name: 'New Delhi' },
    mumbai: { center: [19.0760, 72.8777], name: 'Mumbai' },
    bangalore: { center: [12.9716, 77.5946], name: 'Bangalore' },
    kolkata: { center: [22.5726, 88.3639], name: 'Kolkata' },
    hyderabad: { center: [17.3850, 78.4867], name: 'Hyderabad' }
  };

  // Status colors - using lifecycle colors
  const statusColors = {
    submitted: '#1e40af',
    open: '#1e40af',
    acknowledged: '#4338ca',
    'in-progress': '#92400e',
    progress: '#92400e',
    resolved: '#065f46',
    rejected: '#991b1b'
  };

  /**
   * Initialize the map
   */
  function initMap() {
    const mapContainer = document.getElementById(mapConfig.container);
    if (!mapContainer) return;

    // Create map
    map = L.map(mapConfig.container, {
      center: mapConfig.defaultCenter,
      zoom: mapConfig.defaultZoom,
      minZoom: mapConfig.minZoom,
      maxZoom: mapConfig.maxZoom,
      zoomControl: false
    });

    // Add zoom control to top-right
    L.control.zoom({ position: 'topright' }).addTo(map);

    // Add tile layer (OpenStreetMap)
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    // Initialize marker cluster group
    markerClusterGroup = L.markerClusterGroup({
      showCoverageOnHover: false,
      maxClusterRadius: 50,
      spiderfyOnMaxZoom: true,
      iconCreateFunction: function (cluster) {
        const childCount = cluster.getChildCount();
        let className = 'marker-cluster marker-cluster-';

        if (childCount < 5) {
          className += 'small';
        } else if (childCount < 10) {
          className += 'medium';
        } else {
          className += 'large';
        }

        return L.divIcon({
          html: '<div><span>' + childCount + '</span></div>',
          className: className,
          iconSize: L.point(40, 40)
        });
      }
    });

    map.addLayer(markerClusterGroup);

    // Load initial markers from database
    loadMarkersFromDatabase();

    // If a specific issue id is provided in the URL, focus on it
    focusIssueFromQuery();

    // Initialize filters
    initFilters();

    // Initialize detail card
    initDetailCard();

    // Setup real-time subscriptions (wait for Supabase to be ready)
    if (window.supabaseClient) {
      setupRealtimeSubscription();
    } else {
      window.addEventListener('supabaseReady', () => {
        setupRealtimeSubscription();
      }, { once: true });
    }
  }

  /**
   * Create custom marker icon based on status
   */
  function createMarkerIcon(status) {
    const color = statusColors[status] || statusColors.open;

    return L.divIcon({
      className: 'custom-marker',
      html: `
        <div class="marker-pin" style="background-color: ${color}">
          <div class="marker-pin-inner"></div>
        </div>
        <div class="marker-shadow"></div>
      `,
      iconSize: [30, 42],
      iconAnchor: [15, 42],
      popupAnchor: [0, -42]
    });
  }

  /**
   * Load markers from Supabase database
   */
  async function loadMarkersFromDatabase(filters = {}) {
    // Clear existing markers
    markerClusterGroup.clearLayers();
    markers = [];

    try {
      // Wait for Supabase client
      const client = window.supabaseClient;
      if (!client) {
        console.warn('Supabase not ready, retrying in 1s...');
        setTimeout(() => loadMarkersFromDatabase(filters), 1000);
        return;
      }

      // Build Supabase query with optional filters
      let query = client.from('issues').select('*');

      if (filters.category && filters.category !== 'all') {
        query = query.eq('category', filters.category);
      }
      if (filters.status && filters.status !== 'all') {
        // Map UI filter values to DB values
        const dbStatus = filters.status === 'open' ? 'submitted' :
          filters.status === 'progress' ? 'in-progress' : filters.status;
        query = query.eq('status', dbStatus);
      }

      const { data: issues, error } = await query.order('created_at', { ascending: false });

      if (error) throw error;

      // Filter issues that have valid location data
      const validIssues = (issues || []).filter(issue => {
        if (!issue.location) return false;
        const loc = typeof issue.location === 'string' ? JSON.parse(issue.location) : issue.location;
        return loc && typeof loc.lat === 'number' && typeof loc.lng === 'number';
      });

      // Create markers
      validIssues.forEach(issue => {
        const loc = typeof issue.location === 'string' ? JSON.parse(issue.location) : issue.location;

        // Normalize status for marker color
        let status = issue.status;
        if (status === 'submitted') status = 'open';
        if (status === 'in-progress') status = 'progress';

        const marker = L.marker(
          [loc.lat, loc.lng],
          { icon: createMarkerIcon(status) }
        );

        // Use snake_case field names from raw Supabase response
        const issueData = {
          id: issue.id,
          title: issue.title,
          description: issue.description,
          category: issue.category,
          status: status,
          priority: issue.priority,
          location: {
            address: loc.address || 'Location not specified',
            lat: loc.lat,
            lng: loc.lng
          },
          reportedDate: issue.reported_date || issue.created_at,
          subscribers: issue.subscribers || 0,
          timeline: [
            {
              date: issue.reported_date || issue.created_at,
              status: 'Submitted',
              note: 'Issue reported by citizen'
            }
          ]
        };

        marker.issueData = issueData;

        marker.on('click', function () {
          showIssueDetail(this.issueData);

          if (typeof gsap !== 'undefined') {
            const markerElement = this.getElement();
            if (markerElement) {
              gsap.fromTo(markerElement.querySelector('.marker-pin'),
                { scale: 1.3, y: -10 },
                { scale: 1, y: 0, duration: 0.4, ease: 'bounce.out' }
              );
            }
          }
        });

        markers.push(marker);
        markerClusterGroup.addLayer(marker);
      });

      updateIssueCount(validIssues.length);
    } catch (error) {
      console.error('Error loading issues from database:', error);
      updateIssueCount(0);
    } finally {
      // Signal that markers are ready (first load or any reload)
      if (markersReadyResolve) {
        markersReadyResolve();
        markersReadyResolve = null; // only resolve once
      }
    }
  }

  /**
   * Setup real-time subscription for new issues
   */
  function setupRealtimeSubscription() {
    // Check if Supabase client is available
    if (!window.supabaseClient) {
      console.warn('Supabase client not available for real-time updates');
      return;
    }

    try {
      // Subscribe to changes in the issues table
      realtimeSubscription = window.supabaseClient
        .channel('issues-changes')
        .on(
          'postgres_changes',
          {
            event: '*', // Listen to all events (INSERT, UPDATE, DELETE)
            schema: 'public',
            table: 'issues'
          },
          (payload) => {
            console.log('Real-time update received:', payload);

            // Reload markers when a new issue is added or updated
            if (payload.eventType === 'INSERT' || payload.eventType === 'UPDATE') {
              // If an issue status changed to resolved/completed, notify users
              if (payload.eventType === 'UPDATE' && payload.new) {
                const newStatus = payload.new.status;
                const oldStatus = payload.old?.status;
                if ((newStatus === 'resolved' || newStatus === 'completed') && newStatus !== oldStatus) {
                  showRealtimeToast(`✅ Issue resolved: "${payload.new.title || 'A civic issue'}" has been resolved in your area!`);
                }
              }
              // Get current filters
              const category = document.getElementById('filter-category')?.value || 'all';
              const status = document.getElementById('filter-status')?.value || 'all';
              loadMarkersFromDatabase({ category, status });
            } else if (payload.eventType === 'DELETE') {
              // Remove marker if issue was deleted
              const issueId = payload.old.id;
              const markerToRemove = markers.find(m => m.issueData && m.issueData.id === issueId);
              if (markerToRemove) {
                markerClusterGroup.removeLayer(markerToRemove);
                markers = markers.filter(m => m !== markerToRemove);
                updateIssueCount(markers.length);
              }
            }
          }
        )
        .subscribe();

      console.log('Real-time subscription established');
    } catch (error) {
      console.error('Error setting up real-time subscription:', error);
    }
  }

  /**
   * Cleanup real-time subscription
   */
  function cleanupRealtimeSubscription() {
    if (realtimeSubscription) {
      window.supabaseClient?.removeChannel(realtimeSubscription);
      realtimeSubscription = null;
    }
  }

  /**
   * Show a friendly toast on the map page for realtime updates
   */
  function showRealtimeToast(message) {
    const existing = document.getElementById('map-realtime-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.id = 'map-realtime-toast';
    toast.style.cssText = `
      position: fixed;
      bottom: 80px;
      left: 50%;
      transform: translateX(-50%);
      background: #065f46;
      color: #ffffff;
      padding: 12px 20px;
      border-radius: 8px;
      font-size: 0.875rem;
      font-weight: 500;
      box-shadow: 0 4px 12px rgba(0,0,0,0.15);
      z-index: 9999;
      max-width: 420px;
      text-align: center;
      animation: slideUpFadeIn 0.4s ease;
    `;
    toast.textContent = message;
    document.body.appendChild(toast);
    setTimeout(() => { if (toast.parentNode) toast.remove(); }, 6000);
  }

  /**
   * If URL has ?issue=ID, center map on that issue and open its detail card.
   * Works on both localhost and Vercel (waits for Supabase client + markers to be ready).
   */
  async function focusIssueFromQuery() {
    if (!map) return;

    const params = new URLSearchParams(window.location.search);
    const issueId = params.get('issue');
    if (!issueId) return;

    // Wait for supabaseClient to be ready (handles Vercel cold-start delay)
    let client = window.supabaseClient;
    if (!client) {
      await new Promise(resolve => {
        window.addEventListener('supabaseReady', resolve, { once: true });
        setTimeout(resolve, 4000); // fallback timeout
      });
      client = window.supabaseClient;
    }
    if (!client) {
      console.warn('focusIssueFromQuery: Supabase client not available');
      return;
    }

    try {
      const { data: issue, error } = await client
        .from('issues')
        .select('*')
        .eq('id', issueId)
        .single();

      if (error || !issue || !issue.location) return;

      const loc = typeof issue.location === 'string' ? JSON.parse(issue.location) : issue.location;
      if (!loc.lat || !loc.lng) return;

      // Pan map to issue location immediately
      map.setView([loc.lat, loc.lng], mapConfig.maxZoom - 1);

      let status = issue.status;
      if (status === 'submitted') status = 'open';
      if (status === 'in-progress') status = 'progress';

      const issueData = {
        id: issue.id,
        title: issue.title,
        description: issue.description,
        category: issue.category,
        status: status,
        priority: issue.priority,
        location: { address: loc.address || 'Location not specified', lat: loc.lat, lng: loc.lng },
        reportedDate: issue.reported_date || issue.created_at,
        subscribers: issue.subscribers || 0,
        timeline: [{ date: issue.reported_date || issue.created_at, status: 'Submitted', note: 'Issue reported by citizen' }]
      };

      // Wait for markers to finish loading, then try to uncluster & click the matching marker
      // Use a timeout race so we always show the detail card even if markers take too long
      await Promise.race([
        markersReadyPromise,
        new Promise(resolve => setTimeout(resolve, 3000))
      ]);

      // Try to find the matching marker in the cluster group and zoom to it
      const matchingMarker = markers.find(m => m.issueData && String(m.issueData.id) === String(issueId));
      if (matchingMarker && markerClusterGroup) {
        // zoomToShowLayer unclusters the marker and calls the callback once it's visible
        markerClusterGroup.zoomToShowLayer(matchingMarker, () => {
          // Animate the marker pin
          const el = matchingMarker.getElement();
          if (el && typeof gsap !== 'undefined') {
            gsap.fromTo(el.querySelector('.marker-pin'),
              { scale: 2, y: -15 },
              { scale: 1, y: 0, duration: 0.5, ease: 'bounce.out' }
            );
          }
          showIssueDetail(issueData);
        });
      } else {
        // Marker not found in current loaded set — show detail card directly
        showIssueDetail(issueData);
      }
    } catch (error) {
      console.error('Error fetching issue for focus:', error);
    }
  }

  /**
   * Initialize filter controls
   */
  function initFilters() {
    const filterToggle = document.getElementById('filter-toggle');
    const filterContent = document.getElementById('filter-content');
    const filterClose = document.getElementById('filter-close');
    const filterApply = document.getElementById('filter-apply');
    const filterReset = document.getElementById('filter-reset');

    // Toggle filter panel
    if (filterToggle && filterContent) {
      filterToggle.addEventListener('click', () => {
        filterContent.classList.toggle('open');

        if (typeof gsap !== 'undefined' && filterContent.classList.contains('open')) {
          gsap.fromTo(filterContent,
            { opacity: 0, x: -20 },
            { opacity: 1, x: 0, duration: 0.3, ease: 'power2.out' }
          );
        }
      });
    }

    // Close filter panel
    if (filterClose && filterContent) {
      filterClose.addEventListener('click', () => {
        filterContent.classList.remove('open');
      });
    }

    // Apply filters
    if (filterApply) {
      filterApply.addEventListener('click', applyFilters);
    }

    // Reset filters
    if (filterReset) {
      filterReset.addEventListener('click', resetFilters);
    }

    // City switcher
    const citySelect = document.getElementById('filter-city');
    if (citySelect) {
      citySelect.addEventListener('change', (e) => {
        switchCity(e.target.value);
      });
    }

    // Close panel when clicking outside (on mobile)
    document.addEventListener('click', (e) => {
      if (filterContent && filterContent.classList.contains('open')) {
        if (!filterContent.contains(e.target) && !filterToggle.contains(e.target)) {
          filterContent.classList.remove('open');
        }
      }
    });
  }

  /**
   * Apply filter selections
   */
  function applyFilters() {
    const category = document.getElementById('filter-category')?.value || 'all';
    const status = document.getElementById('filter-status')?.value || 'all';
    const area = document.getElementById('filter-area')?.value || 'all';

    loadMarkersFromDatabase({ category, status, area });

    // Close filter panel on mobile
    const filterContent = document.getElementById('filter-content');
    if (filterContent && window.innerWidth < 768) {
      filterContent.classList.remove('open');
    }

    // Show notification
    showMapNotification('Filters applied');
  }

  /**
   * Reset filters to default
   */
  function resetFilters() {
    document.getElementById('filter-category').value = 'all';
    document.getElementById('filter-status').value = 'all';
    document.getElementById('filter-area').value = 'all';
    document.getElementById('filter-city').value = 'delhi';

    // Reset map to Delhi
    if (map) {
      map.setView(cityCoordinates.delhi.center, mapConfig.defaultZoom);
    }

    loadMarkersFromDatabase();
    showMapNotification('Filters reset');
  }

  /**
   * Switch map to a different city
   */
  function switchCity(cityKey) {
    const city = cityCoordinates[cityKey];
    if (!city || !map) return;

    // Animate map to new city
    map.flyTo(city.center, mapConfig.defaultZoom, {
      duration: 1.5,
      easeLinearity: 0.25
    });

    showMapNotification(`Switched to ${city.name}`);

    // Reload markers for new city
    loadMarkersFromDatabase();
  }

  /**
   * Update issue count display
   */
  function updateIssueCount(count) {
    const countElement = document.getElementById('issue-count-number');
    if (!countElement) return;

    const finalCount = count !== undefined ? count :
      (window.CivicResolve?.mockData?.issues?.length || 0);

    if (typeof gsap !== 'undefined') {
      gsap.to(countElement, {
        textContent: finalCount,
        duration: 0.5,
        snap: { textContent: 1 },
        ease: 'power1.out'
      });
    } else {
      countElement.textContent = finalCount;
    }
  }

  /**
   * Initialize detail card interactions
   */
  function initDetailCard() {
    const detailCard = document.getElementById('issue-detail-card');
    const detailClose = document.getElementById('detail-close');

    if (detailClose && detailCard) {
      detailClose.addEventListener('click', hideIssueDetail);
    }

    // Close on Escape key
    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && detailCard && !detailCard.hidden) {
        hideIssueDetail();
      }
    });
  }

  /**
   * Show issue detail card with data
   */
  function showIssueDetail(issue) {
    const card = document.getElementById('issue-detail-card');
    if (!card || !issue) return;

    // Populate data with consistent status styling
    const statusEl = document.getElementById('detail-status');

    // Use CivicStatus if available for consistent styling
    if (window.CivicStatus) {
      const config = window.CivicStatus.getConfig(issue.status);
      statusEl.textContent = config.label;
      statusEl.className = 'detail-status status-chip';
      statusEl.dataset.status = window.CivicStatus.normalizeStatus(issue.status);
      statusEl.style.backgroundColor = config.bgColor;
      statusEl.style.color = config.textColor;
      statusEl.style.border = `1px solid ${config.borderColor}`;
    } else {
      const data = window.CivicResolve?.mockData;
      statusEl.textContent = data?.statuses[issue.status]?.label || issue.status;
      statusEl.className = 'detail-status status-' + issue.status;
    }

    document.getElementById('detail-id').textContent = issue.id;
    document.getElementById('detail-title').textContent = issue.title;
    document.getElementById('detail-description').textContent = issue.description;
    document.getElementById('detail-location').textContent = issue.location.address;
    document.getElementById('detail-date').textContent = formatDate(issue.reportedDate);
    document.getElementById('detail-subscribers').textContent = issue.subscribers + ' subscribers';

    // Build timeline
    const timelineContainer = document.getElementById('detail-timeline');
    timelineContainer.innerHTML = '';

    issue.timeline.forEach((item, index) => {
      const timelineItem = document.createElement('div');
      timelineItem.className = 'timeline-item';
      timelineItem.innerHTML = `
        <div class="timeline-dot"></div>
        <div class="timeline-content">
          <span class="timeline-date">${formatDate(item.date)}</span>
          <span class="timeline-status">${item.status}</span>
          <p class="timeline-note">${item.note}</p>
        </div>
      `;
      timelineContainer.appendChild(timelineItem);
    });

    // Show card with animation
    card.hidden = false;

    if (typeof gsap !== 'undefined') {
      gsap.fromTo(card,
        { opacity: 0, x: 50, scale: 0.95 },
        { opacity: 1, x: 0, scale: 1, duration: 0.4, ease: 'power2.out' }
      );

      // Animate timeline items
      gsap.fromTo('.timeline-item',
        { opacity: 0, x: 20 },
        { opacity: 1, x: 0, duration: 0.3, stagger: 0.1, delay: 0.2 }
      );
    }
  }

  /**
   * Hide issue detail card
   */
  function hideIssueDetail() {
    const card = document.getElementById('issue-detail-card');
    if (!card) return;

    if (typeof gsap !== 'undefined') {
      gsap.to(card, {
        opacity: 0,
        x: 50,
        duration: 0.3,
        ease: 'power2.in',
        onComplete: () => {
          card.hidden = true;
        }
      });
    } else {
      card.hidden = true;
    }
  }

  /**
   * Format date string
   */
  function formatDate(dateStr) {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric'
    });
  }

  /**
   * Show map notification using CivicStatus toast if available
   */
  function showMapNotification(message, type = 'info') {
    // Use CivicStatus toast if available
    if (window.CivicStatus?.showToast) {
      window.CivicStatus.showToast(message, type);
      return;
    }

    // Fallback to original notification
    const existing = document.querySelector('.map-notification');
    if (existing) existing.remove();

    const notification = document.createElement('div');
    notification.className = 'map-notification';
    notification.textContent = message;
    document.body.appendChild(notification);

    if (typeof gsap !== 'undefined') {
      gsap.fromTo(notification,
        { opacity: 0, y: 20 },
        { opacity: 1, y: 0, duration: 0.3 }
      );

      gsap.to(notification, {
        opacity: 0,
        y: -20,
        duration: 0.3,
        delay: 2,
        onComplete: () => notification.remove()
      });
    } else {
      setTimeout(() => notification.remove(), 2500);
    }
  }

  // Initialize when DOM ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initMap);
  } else {
    initMap();
  }

  // Cleanup on page unload
  window.addEventListener('beforeunload', () => {
    cleanupRealtimeSubscription();
  });

  // Export
  window.CivicResolve = window.CivicResolve || {};
  window.CivicResolve.map = {
    init: initMap,
    loadMarkers: loadMarkersFromDatabase,
    applyFilters: applyFilters
  };

})();
