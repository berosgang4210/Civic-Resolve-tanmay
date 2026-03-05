/**
 * Civic-Resolve - Report Page Module
 * Handles report form interactions and UI simulations
 */

(function () {
  'use strict';

  // Wait for DOM and GSAP
  function init() {
    if (typeof gsap === 'undefined') {
      console.warn('GSAP not loaded');
    }

    initCategorySelection();
    initIdentitySelection();
    initMapIntegration();
    initUploadArea();
    initUrgencySelector();
    initFormSubmission();
    initCharacterCounter();
    initScrollReveal();
    initNearbyIssues();
  }

  /**
   * Category Card Selection
   */
  function initCategorySelection() {
    const categoryCards = document.querySelectorAll('.category-card');

    categoryCards.forEach(card => {
      card.addEventListener('click', function () {
        // Remove selection from all
        categoryCards.forEach(c => c.classList.remove('selected'));
        // Add selection to clicked
        this.classList.add('selected');

        // Animate selection
        if (typeof gsap !== 'undefined') {
          gsap.fromTo(this,
            { scale: 0.95 },
            { scale: 1, duration: 0.3, ease: 'back.out(1.7)' }
          );
        }

        // Update progress
        updateProgress(1, true);
      });
    });
  }

  /**
   * Identity Level Selection
   */
  function initIdentitySelection() {
    const identityCards = document.querySelectorAll('.identity-card');

    identityCards.forEach(card => {
      card.addEventListener('click', function () {
        if (this.classList.contains('locked')) {
          // Show locked notification
          showNotification('Verified Resident requires address verification. Coming soon!', 'info');
          return;
        }

        // Remove selection from all
        identityCards.forEach(c => c.classList.remove('selected'));
        // Add selection to clicked
        this.classList.add('selected');

        // Animate
        if (typeof gsap !== 'undefined') {
          gsap.fromTo(this.querySelector('.identity-check'),
            { scale: 0, opacity: 0 },
            { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(2)' }
          );
        }

        updateProgress(2, true);
      });
    });
  }

  /**
   * Map Integration with Leaflet (shared behavior with Issue Map)
   */
  function initMapIntegration() {
    const mapContainer = document.getElementById('location-map');
    const boundaryWarning = document.getElementById('boundary-warning');
    const addressInput = document.getElementById('location-address');
    const coordsContainer = document.querySelector('.location-coords');

    if (!mapContainer || typeof L === 'undefined') {
      console.warn('Leaflet not available or map container missing');
      return;
    }

    // Make address editable so user can type a location
    if (addressInput) {
      addressInput.removeAttribute('readonly');
    }

    const defaultCenter = [28.6139, 77.2090];
    const map = L.map(mapContainer, {
      center: defaultCenter,
      zoom: 14,
      zoomControl: false
    });

    // Add zoom control to top-right (like issue map)
    L.control.zoom({ position: 'topright' }).addTo(map);

    // Add tile layer
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
    }).addTo(map);

    let marker = L.marker(defaultCenter, {
      draggable: true
    }).addTo(map);

    // Initial display
    updateLocationDisplay(defaultCenter[0], defaultCenter[1], '123 Main Street, Downtown District');

    // Helper: update text under map
    function updateLocationDisplay(lat, lng, addressText) {
      if (coordsContainer) {
        const spans = coordsContainer.querySelectorAll('span');
        if (spans[0]) spans[0].textContent = 'Lat: ' + lat.toFixed(4);
        if (spans[1]) spans[1].textContent = 'Lng: ' + lng.toFixed(4);
      }
      if (addressInput && addressText) {
        addressInput.value = addressText;
      }
    }

    // When user clicks on map, move marker and update address text
    map.on('click', async function (e) {
      const { lat, lng } = e.latlng;
      marker.setLatLng(e.latlng);
      if (addressInput) addressInput.value = 'Getting address...';
      const addressText = await realReverseGeocode(lat, lng);
      updateLocationDisplay(lat, lng, addressText);
      handleBoundaryCheck(lat, lng, boundaryWarning);
      handleLocationChosen();
    });

    // When user drags marker, keep text box in sync
    marker.on('moveend', async function (e) {
      const { lat, lng } = e.target.getLatLng();
      if (addressInput) addressInput.value = 'Getting address...';
      const addressText = await realReverseGeocode(lat, lng);
      updateLocationDisplay(lat, lng, addressText);
      handleBoundaryCheck(lat, lng, boundaryWarning);
      handleLocationChosen();
    });

    // When user edits address, nudge marker (simple mock geocode)
    if (addressInput) {
      addressInput.addEventListener('change', function () {
        const text = this.value || '';
        const target = mockGeocode(text, defaultCenter);
        marker.setLatLng(target);
        map.setView(target, map.getZoom());
        updateLocationDisplay(target.lat, target.lng, text);
        handleBoundaryCheck(target.lat, target.lng, boundaryWarning);
        handleLocationChosen();
      });
    }

    // Map controls visual feedback only (buttons still look/behave same)
    const mapControls = document.querySelectorAll('.map-control-btn');
    mapControls.forEach(btn => {
      btn.addEventListener('click', function (e) {
        e.stopPropagation();

        if (this.title === 'Zoom in') {
          map.zoomIn();
        } else if (this.title === 'Zoom out') {
          map.zoomOut();
        } else if (this.title === 'My location') {
          map.setView(defaultCenter, 15);
        }

        if (typeof gsap !== 'undefined') {
          gsap.fromTo(this,
            { scale: 0.9 },
            { scale: 1, duration: 0.2, ease: 'power2.out' }
          );
        }
      });
    });

    // Close boundary warning
    const warningClose = document.querySelector('.warning-close');
    if (warningClose && boundaryWarning) {
      warningClose.addEventListener('click', function () {
        boundaryWarning.classList.remove('visible');
      });
    }

    function handleLocationChosen() {
      updateProgress(3, true);

      const dedupSection = document.querySelector('.dedup-section');
      if (dedupSection && typeof gsap !== 'undefined') {
        gsap.to(dedupSection, {
          opacity: 1,
          height: 'auto',
          duration: 0.5,
          ease: 'power2.out'
        });
      }
    }
  }

  function handleBoundaryCheck(lat, lng, warningEl) {
    if (!warningEl) return;

    // Treat these cities as in-service: Delhi, Mumbai, Hyderabad, Kolkata
    const serviceCities = [
      { lat: 28.6139, lng: 77.2090 }, // Delhi
      { lat: 19.0760, lng: 72.8777 }, // Mumbai
      { lat: 17.3850, lng: 78.4867 }, // Hyderabad
      { lat: 22.5726, lng: 88.3639 }, // Kolkata
    ];

    // Compute the minimum distance in "lat/lng space"
    let minDistance = Infinity;
    serviceCities.forEach(city => {
      const d = Math.sqrt(Math.pow(lat - city.lat, 2) + Math.pow(lng - city.lng, 2));
      if (d < minDistance) minDistance = d;
    });

    // Rough threshold: if we're reasonably near ANY of the service cities, hide warning
    const inService = minDistance < 1; // ~100km radius, good enough for this mock

    if (!inService) {
      warningEl.classList.add('visible');
      if (typeof gsap !== 'undefined') {
        gsap.fromTo(warningEl,
          { opacity: 0, y: -10 },
          { opacity: 1, y: 0, duration: 0.4, ease: 'power2.out' }
        );
      }
    } else {
      warningEl.classList.remove('visible');
    }
  }

  // Very lightweight "mock geocoder" using the mock issues dataset
  function mockGeocode(query, fallbackCenter) {
    const data = window.CivicResolve?.mockData;
    if (!data || !query) {
      return { lat: fallbackCenter[0], lng: fallbackCenter[1] };
    }

    const issues = data.issues || (data.getAllIssues ? data.getAllIssues() : []);
    const lower = query.toLowerCase();
    const match = issues.find(issue =>
      issue.location?.address?.toLowerCase().includes(lower)
    );

    if (match && match.location) {
      return { lat: match.location.lat, lng: match.location.lng };
    }

    // Fallback: small offset around default center so it still feels responsive
    return {
      lat: fallbackCenter[0] + (Math.random() - 0.5) * 0.01,
      lng: fallbackCenter[1] + (Math.random() - 0.5) * 0.01
    };
  }

  /**
   * Real reverse geocoder using OpenStreetMap Nominatim API
   * Returns actual road/street name for the given coordinates
   */
  async function realReverseGeocode(lat, lng) {
    try {
      const url = `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&zoom=18&addressdetails=1`;
      const response = await fetch(url, {
        headers: { 'Accept-Language': 'en' }
      });
      if (!response.ok) throw new Error('Nominatim error');
      const data = await response.json();

      const a = data.address || {};
      // Build a human-readable address from most specific to least
      const parts = [
        a.road || a.pedestrian || a.footway || a.path || a.cycleway,
        a.neighbourhood || a.suburb || a.district || a.city_district,
        a.city || a.town || a.village || a.county,
        a.state
      ].filter(Boolean);

      return parts.length > 0 ? parts.join(', ') : (data.display_name || `${lat.toFixed(4)}, ${lng.toFixed(4)}`);
    } catch (e) {
      console.warn('Reverse geocode failed:', e);
      return `${lat.toFixed(4)}, ${lng.toFixed(4)}`;
    }
  }

  /**
   * File Upload Area
   */
  function initUploadArea() {
    const uploadArea = document.getElementById('upload-area');
    const fileInput = document.getElementById('photo-upload');
    const previewArea = document.getElementById('upload-preview');

    if (!uploadArea || !fileInput) return;

    // Click to upload
    uploadArea.addEventListener('click', () => fileInput.click());

    // Drag and drop visual feedback
    uploadArea.addEventListener('dragover', function (e) {
      e.preventDefault();
      this.classList.add('dragover');
    });

    uploadArea.addEventListener('dragleave', function () {
      this.classList.remove('dragover');
    });

    uploadArea.addEventListener('drop', function (e) {
      e.preventDefault();
      this.classList.remove('dragover');
      const files = e.dataTransfer?.files;
      if (files && files.length > 0) {
        handleSelectedFiles(files);
      }
    });

    // File input change
    fileInput.addEventListener('change', function () {
      if (this.files && this.files.length > 0) {
        // Store reference to selected files for upload on submit
        this._selectedFiles = Array.from(this.files).filter(f => f.type.startsWith('image/'));
        handleSelectedFiles(this.files);
        // Allow selecting the same file again
        this.value = '';
      }
    });

    // Remove preview
    if (previewArea) {
      previewArea.addEventListener('click', function (e) {
        if (e.target.classList.contains('preview-remove')) {
          const item = e.target.closest('.preview-item');
          if (item && typeof gsap !== 'undefined') {
            gsap.to(item, {
              opacity: 0,
              scale: 0.8,
              duration: 0.3,
              onComplete: () => item.remove()
            });
          } else if (item) {
            item.remove();
          }
        }
      });
    }
  }

  function handleSelectedFiles(fileList) {
    const previewArea = document.getElementById('upload-preview');
    if (!previewArea || !fileList || !fileList.length) return;

    // Clear placeholder previews on first real upload
    if (previewArea.children.length > 0) {
      previewArea.innerHTML = '';
    }

    const files = Array.from(fileList).filter(file => file.type && file.type.startsWith('image/'));

    files.forEach(file => {
      const item = document.createElement('div');
      item.className = 'preview-item';

      const imageDiv = document.createElement('div');
      imageDiv.className = 'preview-image';

      const removeBtn = document.createElement('button');
      removeBtn.type = 'button';
      removeBtn.className = 'preview-remove';
      removeBtn.setAttribute('aria-label', 'Remove image');
      removeBtn.textContent = '×';

      item.appendChild(imageDiv);
      item.appendChild(removeBtn);
      previewArea.appendChild(item);

      const reader = new FileReader();
      reader.onload = function (ev) {
        imageDiv.style.backgroundImage = `url('${ev.target.result}')`;
        imageDiv.style.backgroundSize = 'cover';
        imageDiv.style.backgroundPosition = 'center';
      };
      reader.readAsDataURL(file);

      if (typeof gsap !== 'undefined') {
        gsap.fromTo(item,
          { opacity: 0, scale: 0.8 },
          { opacity: 1, scale: 1, duration: 0.3, ease: 'back.out(1.7)' }
        );
      }
    });

    if (files.length > 0) {
      showNotification('Image uploaded successfully', 'success');
    }
  }

  /**
   * Urgency Level Selector
   */
  function initUrgencySelector() {
    const urgencyOptions = document.querySelectorAll('.urgency-option');

    urgencyOptions.forEach(option => {
      option.addEventListener('click', function () {
        urgencyOptions.forEach(o => o.classList.remove('selected'));
        this.classList.add('selected');

        if (typeof gsap !== 'undefined') {
          gsap.fromTo(this.querySelector('.urgency-dot'),
            { scale: 1.5 },
            { scale: 1, duration: 0.3, ease: 'elastic.out(1, 0.5)' }
          );
        }
      });
    });
  }

  /**
   * Character Counter for Textarea
   */
  function initCharacterCounter() {
    const textarea = document.getElementById('issue-description');
    const counter = document.getElementById('char-count');

    if (!textarea || !counter) return;

    textarea.addEventListener('input', function () {
      const count = this.value.length;
      counter.textContent = count;

      if (count > 900) {
        counter.style.color = 'var(--color-warning)';
      } else if (count > 1000) {
        counter.style.color = 'var(--color-error)';
      } else {
        counter.style.color = '';
      }
    });
  }

  /**
   * Form Submission with Success Modal
   */
  function initFormSubmission() {
    const form = document.getElementById('report-form');
    const submitBtn = document.getElementById('submit-btn');
    const modal = document.getElementById('success-modal');
    const closeModalBtn = document.getElementById('close-modal');

    if (!form || !submitBtn || !modal) return;

    form.addEventListener('submit', async function (e) {
      e.preventDefault();

      // Check if user is authenticated — first try localStorage session,
      // then fall back to the live Supabase session (fixes "failed to submit"
      // in normal browser tabs where localStorage may be stale/missing).
      let session = window.CivicAuth?.getSession?.();

      if (!session && window.supabaseClient) {
        try {
          const { data: { session: supaSession } } = await window.supabaseClient.auth.getSession();
          if (supaSession && supaSession.user) {
            // Re-sync localStorage so future calls work
            session = {
              id: supaSession.user.id,
              userId: supaSession.user.id,
              email: supaSession.user.email,
              name: supaSession.user.user_metadata?.name || supaSession.user.email.split('@')[0],
              role: supaSession.user.user_metadata?.role || 'citizen',
            };
            try { localStorage.setItem('civic_resolve_session', JSON.stringify(session)); } catch (_) { }
          }
        } catch (err) {
          console.warn('Could not fetch live Supabase session:', err);
        }
      }

      if (!session) {
        // Store form data temporarily
        const formData = new FormData(form);
        sessionStorage.setItem('pending_report', JSON.stringify({
          title: formData.get('title') || document.getElementById('issue-title')?.value,
          description: formData.get('description') || document.getElementById('issue-description')?.value,
          category: document.querySelector('.category-card.selected')?.dataset.category,
          address: document.getElementById('location-address')?.value,
        }));

        // Redirect to login
        sessionStorage.setItem('civic_redirect', 'report.html');
        window.location.replace('login.html');
        return;
      }

      // Show loading state
      submitBtn.disabled = true;
      submitBtn.querySelector('.btn-text').hidden = true;
      submitBtn.querySelector('.btn-loader').hidden = false;

      // Get form data
      const titleInput = document.getElementById('issue-title');
      const descInput = document.getElementById('issue-description');
      const addressInput = document.getElementById('location-address');
      const coordsContainer = document.querySelector('.location-coords');
      const urgencyOption = document.querySelector('.urgency-option.selected');
      const categoryCard = document.querySelector('.category-card.selected');

      if (!titleInput || !descInput || !addressInput || !coordsContainer) {
        submitBtn.disabled = false;
        submitBtn.querySelector('.btn-text').hidden = false;
        submitBtn.querySelector('.btn-loader').hidden = true;
        showNotification('Please fill in all required fields', 'error');
        return;
      }

      if (!categoryCard) {
        submitBtn.disabled = false;
        submitBtn.querySelector('.btn-text').hidden = false;
        submitBtn.querySelector('.btn-loader').hidden = true;
        showNotification('Please select a category', 'error');
        return;
      }

      const title = titleInput.value.trim();
      const description = descInput.value.trim();
      const address = addressInput.value.trim();

      const spans = coordsContainer.querySelectorAll('span');
      const latText = spans[0] ? spans[0].textContent.replace('Lat:', '').trim() : '28.6139';
      const lngText = spans[1] ? spans[1].textContent.replace('Lng:', '').trim() : '77.2090';

      const lat = parseFloat(latText) || 28.6139;
      const lng = parseFloat(lngText) || 77.2090;

      const urgency = urgencyOption ? urgencyOption.dataset.urgency || 'medium' : 'medium';
      const category = categoryCard ? categoryCard.dataset.category || 'roads' : 'roads';

      // Collect selected images from preview area
      const previewItems = document.querySelectorAll('#upload-preview .preview-item');
      const fileInput = document.getElementById('photo-upload');

      // Save to Supabase database
      try {
        // Upload images first (if any), then save issue with URLs
        let imageUrls = [];
        if (fileInput && fileInput._selectedFiles && fileInput._selectedFiles.length > 0) {
          imageUrls = await uploadImagesToSupabase(fileInput._selectedFiles, session.userId);
        }

        const issue = await saveIssueToDatabase(title, description, address, lat, lng, category, urgency, session, imageUrls);
        // Display tracking number (use issue ID)
        document.getElementById('tracking-number').textContent = issue.id || 'N/A';
        showSuccessModal();
        updateProgress(4, true);
      } catch (err) {
        console.error('Failed to save issue:', err);
        showNotification('Failed to submit issue. Please try again.', 'error');
      } finally {
        // Always re-enable button regardless of success/failure
        submitBtn.disabled = false;
        submitBtn.querySelector('.btn-text').hidden = false;
        submitBtn.querySelector('.btn-loader').hidden = true;
      }
    });

    // Close modal
    if (closeModalBtn) {
      closeModalBtn.addEventListener('click', hideSuccessModal);
    }

    // Close on overlay click
    modal.addEventListener('click', function (e) {
      if (e.target === this) {
        hideSuccessModal();
      }
    });

    // Close on Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !modal.hidden) {
        hideSuccessModal();
      }
    });
  }

  function showSuccessModal() {
    const modal = document.getElementById('success-modal');
    if (!modal) return;

    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    if (typeof gsap !== 'undefined') {
      const tl = gsap.timeline();

      tl.fromTo(modal,
        { opacity: 0 },
        { opacity: 1, duration: 0.3 }
      );

      tl.fromTo('.modal-content',
        { opacity: 0, scale: 0.9, y: 20 },
        { opacity: 1, scale: 1, y: 0, duration: 0.4, ease: 'back.out(1.7)' },
        '-=0.1'
      );

      // Animate checkmark
      tl.fromTo('.success-circle',
        { scale: 0 },
        { scale: 1, duration: 0.5, ease: 'back.out(2)' },
        '-=0.2'
      );

      tl.fromTo('.checkmark-check',
        { strokeDashoffset: 50 },
        { strokeDashoffset: 0, duration: 0.5, ease: 'power2.out' },
        '-=0.2'
      );
    }
  }

  /**
   * Upload selected images to Supabase 'issue' storage bucket.
   * Files stored under: issue/<userId>/<timestamp>-<filename>
   * Returns array of public URLs.
   */
  async function uploadImagesToSupabase(files, userId) {
    const client = window.supabaseClient;
    if (!client || !files || !files.length) return [];

    const urls = [];
    const BUCKET = 'issue';

    for (const file of files) {
      try {
        const ts = Date.now();
        const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
        const path = `${userId}/${ts}-${safeName}`;

        const { error } = await client.storage
          .from(BUCKET)
          .upload(path, file, {
            contentType: file.type,
            upsert: false
          });

        if (error) {
          console.warn('Image upload failed for', file.name, error.message);
          continue;
        }

        // Get public URL
        const { data } = client.storage.from(BUCKET).getPublicUrl(path);
        if (data?.publicUrl) urls.push(data.publicUrl);
      } catch (e) {
        console.warn('Upload error:', e);
      }
    }

    if (urls.length > 0) {
      showNotification(`${urls.length} image(s) uploaded successfully`, 'success');
    }
    return urls;
  }

  /**
   * Save issue to Supabase database
   */
  async function saveIssueToDatabase(title, description, address, lat, lng, category, priority, session, imageUrls = []) {
    if (!session || !session.userId) {
      throw new Error('User not authenticated');
    }

    if (!window.supabaseClient) {
      throw new Error('Supabase client not initialized');
    }

    // Extract area from coordinates or address
    const area = extractAreaFromLocation(lat, lng, address);

    const issueData = {
      title: title || 'Reported civic issue',
      description: description,
      category: category || 'roads',
      status: 'submitted',
      priority: priority === 'critical' ? 'critical' : priority,
      area: area,
      location: {
        address: address,
        lat: lat,
        lng: lng
      },
      images: imageUrls,
      reported_by: session.userId,
      reported_date: new Date().toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };

    try {
      // Create issue in Supabase
      const { data: issue, error: issueError } = await window.supabaseClient
        .from('issues')
        .insert(issueData)
        .select()
        .single();

      if (issueError) {
        throw new Error(issueError.message || 'Failed to save issue');
      }

      // Create initial timeline entry
      try {
        await window.supabaseClient
          .from('timeline')
          .insert({
            issue_id: issue.id,
            status: 'submitted',
            note: 'Issue reported by citizen',
            created_by: session.userId,
            created_at: new Date().toISOString()
          });
      } catch (timelineErr) {
        console.warn('Failed to create timeline entry:', timelineErr);
      }

      return issue;
    } catch (error) {
      console.error('Error saving issue to database:', error);
      throw error;
    }
  }

  /**
   * Extract area/zone from coordinates
   * Simple logic based on lat/lng to determine Delhi zones
   */
  function extractAreaFromLocation(lat, lng, address) {
    // Try to extract from address first
    const addressLower = address.toLowerCase();

    // Check for explicit zone mentions in address
    if (addressLower.includes('downtown') || addressLower.includes('connaught')) return 'downtown';
    if (addressLower.includes('north') || addressLower.includes('rohini') || addressLower.includes('model town')) return 'north';
    if (addressLower.includes('south') || addressLower.includes('hauz khas') || addressLower.includes('saket')) return 'south';
    if (addressLower.includes('east') || addressLower.includes('preet vihar') || addressLower.includes('mayur vihar')) return 'east';
    if (addressLower.includes('west') || addressLower.includes('rajouri') || addressLower.includes('janakpuri')) return 'west';
    if (addressLower.includes('central') || addressLower.includes('delhi')) return 'central';

    // Fallback: Use coordinates to determine zone (Delhi-centric)
    // Delhi center is approximately at 28.6139, 77.2090
    const centerLat = 28.6139;
    const centerLng = 77.2090;

    // Simple quadrant-based logic
    if (Math.abs(lat - centerLat) < 0.05 && Math.abs(lng - centerLng) < 0.05) {
      return 'central'; // Close to center
    } else if (lat > centerLat + 0.05) {
      return 'north';
    } else if (lat < centerLat - 0.05) {
      return 'south';
    } else if (lng > centerLng + 0.05) {
      return 'east';
    } else if (lng < centerLng - 0.05) {
      return 'west';
    }

    return 'central'; // Default fallback
  }

  function hideSuccessModal() {
    const modal = document.getElementById('success-modal');
    if (!modal) return;

    if (typeof gsap !== 'undefined') {
      gsap.to(modal, {
        opacity: 0,
        duration: 0.3,
        onComplete: () => {
          modal.hidden = true;
          document.body.style.overflow = '';
        }
      });
    } else {
      modal.hidden = true;
      document.body.style.overflow = '';
    }
  }

  /**
   * Progress Indicator
   */
  function updateProgress(step, completed) {
    const steps = document.querySelectorAll('.progress-step');

    steps.forEach((s, index) => {
      const stepNum = parseInt(s.dataset.step);

      if (stepNum < step) {
        s.classList.add('completed');
        s.classList.remove('active');
      } else if (stepNum === step) {
        s.classList.add('active');
        if (completed) s.classList.add('completed');
      } else {
        s.classList.remove('active', 'completed');
      }
    });
  }

  /**
   * Scroll Reveal Animation
   */
  function initScrollReveal() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') return;

    gsap.registerPlugin(ScrollTrigger);

    gsap.utils.toArray('.report-section[data-scroll-reveal]').forEach(section => {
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

  /**
   * Nearby Issues Subscribe Buttons
   */
  function initNearbyIssues() {
    const subscribeButtons = document.querySelectorAll('.btn-subscribe');

    subscribeButtons.forEach(btn => {
      btn.addEventListener('click', function () {
        const wasSubscribed = this.classList.contains('subscribed');

        if (wasSubscribed) {
          this.classList.remove('subscribed');
          this.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"/>
            </svg>
            Subscribe to Updates
          `;
          showNotification('Unsubscribed from issue updates', 'info');
        } else {
          this.classList.add('subscribed');
          this.innerHTML = `
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M5 13l4 4L19 7"/>
            </svg>
            Subscribed
          `;
          showNotification('You will receive updates for this issue', 'success');
        }

        if (typeof gsap !== 'undefined') {
          gsap.fromTo(this,
            { scale: 0.95 },
            { scale: 1, duration: 0.3, ease: 'back.out(1.7)' }
          );
        }
      });
    });
  }

  /**
   * Simple Notification Toast
   */
  function showNotification(message, type = 'info') {
    // Remove existing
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
