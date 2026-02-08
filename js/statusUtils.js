/**
 * Civic-Resolve - Status Utilities Module
 * Provides consistent status chips and notifications across all pages
 */

const CivicStatus = (function() {
  'use strict';

  // Status definitions with consistent colors
  const STATUS_CONFIG = {
    submitted: {
      label: 'Submitted',
      bgColor: '#dbeafe',
      textColor: '#1e40af',
      borderColor: '#93c5fd',
      icon: 'send'
    },
    acknowledged: {
      label: 'Acknowledged',
      bgColor: '#e0e7ff',
      textColor: '#4338ca',
      borderColor: '#a5b4fc',
      icon: 'check-circle'
    },
    'in-progress': {
      label: 'In Progress',
      bgColor: '#fef3c7',
      textColor: '#92400e',
      borderColor: '#fcd34d',
      icon: 'loader'
    },
    progress: {
      label: 'In Progress',
      bgColor: '#fef3c7',
      textColor: '#92400e',
      borderColor: '#fcd34d',
      icon: 'loader'
    },
    resolved: {
      label: 'Resolved',
      bgColor: '#d1fae5',
      textColor: '#065f46',
      borderColor: '#6ee7b7',
      icon: 'check'
    },
    rejected: {
      label: 'Rejected',
      bgColor: '#fee2e2',
      textColor: '#991b1b',
      borderColor: '#fca5a5',
      icon: 'x-circle'
    },
    pending: {
      label: 'Pending',
      bgColor: '#f3f4f6',
      textColor: '#4b5563',
      borderColor: '#d1d5db',
      icon: 'clock'
    },
    assigned: {
      label: 'Assigned',
      bgColor: '#fce7f3',
      textColor: '#9d174d',
      borderColor: '#f9a8d4',
      icon: 'users'
    },
    open: {
      label: 'Open',
      bgColor: '#fef3c7',
      textColor: '#92400e',
      borderColor: '#fcd34d',
      icon: 'alert-circle'
    }
  };

  // Normalize status key
  function normalizeStatus(status) {
    if (!status) return 'pending';
    const normalized = status.toLowerCase().replace(/\s+/g, '-').replace('_', '-');
    return STATUS_CONFIG[normalized] ? normalized : 'pending';
  }

  // Get status configuration
  function getConfig(status) {
    return STATUS_CONFIG[normalizeStatus(status)] || STATUS_CONFIG.pending;
  }

  // Create status chip HTML
  function createChip(status, options = {}) {
    const config = getConfig(status);
    const size = options.size || 'md';
    const interactive = options.interactive || false;
    
    const sizeClasses = {
      sm: 'status-chip-sm',
      md: 'status-chip-md',
      lg: 'status-chip-lg'
    };

    const chip = document.createElement('span');
    chip.className = `status-chip ${sizeClasses[size]} ${interactive ? 'status-chip-interactive' : ''}`;
    chip.dataset.status = normalizeStatus(status);
    chip.style.cssText = `
      background-color: ${config.bgColor};
      color: ${config.textColor};
      border: 1px solid ${config.borderColor};
    `;
    chip.textContent = config.label;
    
    return chip;
  }

  // Get inline styles for status
  function getInlineStyles(status) {
    const config = getConfig(status);
    return {
      backgroundColor: config.bgColor,
      color: config.textColor,
      borderColor: config.borderColor
    };
  }

  // Get CSS class for status
  function getStatusClass(status) {
    return `status-${normalizeStatus(status)}`;
  }

  // Update existing element with status
  function updateElement(element, newStatus) {
    if (!element) return;
    
    const config = getConfig(newStatus);
    const oldStatus = element.dataset.status;
    
    element.dataset.status = normalizeStatus(newStatus);
    element.textContent = config.label;
    element.style.backgroundColor = config.bgColor;
    element.style.color = config.textColor;
    element.style.borderColor = config.borderColor;
    
    // Animate change
    if (oldStatus !== normalizeStatus(newStatus) && typeof gsap !== 'undefined') {
      gsap.fromTo(element,
        { scale: 0.8, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.3, ease: 'back.out(1.7)' }
      );
    }
    
    return element;
  }

  // Show toast notification
  function showToast(message, type = 'info', duration = 3000) {
    // Remove existing toast
    const existing = document.querySelector('.civic-toast');
    if (existing) existing.remove();

    const toast = document.createElement('div');
    toast.className = `civic-toast civic-toast-${type}`;
    
    // Icon based on type
    const icons = {
      info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
      success: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 11-5.93-9.14"/><path d="M22 4L12 14.01l-3-3"/></svg>',
      warning: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z"/></svg>',
      error: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><path d="M15 9l-6 6M9 9l6 6"/></svg>',
      status: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83"/></svg>'
    };

    toast.innerHTML = `
      <span class="civic-toast-icon">${icons[type] || icons.info}</span>
      <span class="civic-toast-message">${message}</span>
      <button class="civic-toast-close" aria-label="Dismiss">&times;</button>
    `;

    document.body.appendChild(toast);

    // Close button
    toast.querySelector('.civic-toast-close').addEventListener('click', () => {
      dismissToast(toast);
    });

    // Animate in
    if (typeof gsap !== 'undefined') {
      gsap.fromTo(toast,
        { opacity: 0, y: 50, x: '-50%' },
        { opacity: 1, y: 0, duration: 0.4, ease: 'power3.out' }
      );
    }

    // Auto dismiss
    if (duration > 0) {
      setTimeout(() => dismissToast(toast), duration);
    }

    return toast;
  }

  // Dismiss toast
  function dismissToast(toast) {
    if (!toast || !toast.parentNode) return;
    
    if (typeof gsap !== 'undefined') {
      gsap.to(toast, {
        opacity: 0,
        y: -20,
        duration: 0.3,
        ease: 'power2.in',
        onComplete: () => toast.remove()
      });
    } else {
      toast.remove();
    }
  }

  // Show status change notification
  function notifyStatusChange(issueId, oldStatus, newStatus) {
    const newConfig = getConfig(newStatus);
    const message = `Issue ${issueId} status changed to ${newConfig.label}`;
    showToast(message, 'status', 4000);
  }

  // Simulate status transition with animation
  function animateStatusTransition(element, newStatus, callback) {
    if (typeof gsap !== 'undefined') {
      gsap.to(element, {
        scale: 0.8,
        opacity: 0,
        duration: 0.2,
        ease: 'power2.in',
        onComplete: () => {
          updateElement(element, newStatus);
          gsap.to(element, {
            scale: 1,
            opacity: 1,
            duration: 0.3,
            ease: 'back.out(1.7)',
            onComplete: callback
          });
        }
      });
    } else {
      updateElement(element, newStatus);
      if (callback) callback();
    }
  }

  // Get all valid statuses
  function getStatuses() {
    return ['submitted', 'acknowledged', 'in-progress', 'resolved', 'rejected'];
  }

  // Get status label
  function getLabel(status) {
    return getConfig(status).label;
  }

  // Public API
  return {
    getConfig,
    createChip,
    getInlineStyles,
    getStatusClass,
    updateElement,
    showToast,
    notifyStatusChange,
    animateStatusTransition,
    getStatuses,
    getLabel,
    normalizeStatus
  };

})();

// Make globally available
window.CivicStatus = CivicStatus;
