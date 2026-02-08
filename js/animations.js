/**
 * Civic-Resolve - Animations Module
 * GSAP-powered animations for a calm, official, and trustworthy experience
 */

(function() {
  'use strict';

  // Wait for GSAP to load
  function initAnimations() {
    if (typeof gsap === 'undefined' || typeof ScrollTrigger === 'undefined') {
      console.warn('GSAP not loaded, animations disabled');
      return;
    }

    // Register ScrollTrigger plugin
    gsap.registerPlugin(ScrollTrigger);

    // Initialize all animations
    initHeroAnimations();
    initScrollRevealAnimations();
    initParallaxEffects();
    initMobileNav();
  }

  /**
   * Hero Section Animations
   * Smooth text reveal with staggered timing
   */
  function initHeroAnimations() {
    const heroTitleLines = document.querySelectorAll('[data-hero-text]');
    
    if (heroTitleLines.length === 0) return;

    // Create hero timeline
    const heroTimeline = gsap.timeline({
      defaults: {
        duration: 0.8,
        ease: 'power3.out'
      }
    });

    // Animate title lines with stagger
    heroTimeline.to('.hero-title-line', {
      opacity: 1,
      y: 0,
      stagger: 0.15,
      duration: 0.9
    });

    // Animate subtitle
    heroTimeline.to('.hero-subtitle', {
      opacity: 1,
      y: 0,
      duration: 0.7
    }, '-=0.4');

    // Animate CTA buttons
    heroTimeline.to('.hero-cta', {
      opacity: 1,
      y: 0,
      duration: 0.6
    }, '-=0.3');
  }

  /**
   * Scroll-Triggered Reveal Animations
   * Fade in elements as they enter viewport
   */
  function initScrollRevealAnimations() {
    // Section headers
    gsap.utils.toArray('.section-header[data-scroll-reveal]').forEach(header => {
      gsap.fromTo(header, 
        {
          opacity: 0,
          y: 40
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: header,
            start: 'top 85%',
            once: true
          }
        }
      );
    });

    // Pillar cards with staggered reveal
    const pillarCards = gsap.utils.toArray('.pillar-card');
    if (pillarCards.length > 0) {
      gsap.fromTo(pillarCards,
        {
          opacity: 0,
          y: 50
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.7,
          stagger: 0.15,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.pillars-grid',
            start: 'top 80%',
            once: true
          }
        }
      );
    }

    // Timeline steps with sequential reveal
    const timelineSteps = gsap.utils.toArray('.timeline-step');
    if (timelineSteps.length > 0) {
      gsap.fromTo(timelineSteps,
        {
          opacity: 0,
          y: 40
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.6,
          stagger: 0.2,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: '.timeline',
            start: 'top 75%',
            once: true
          }
        }
      );
    }

    // Stats section
    const statsGrid = document.querySelector('.stats-grid');
    if (statsGrid) {
      gsap.fromTo(statsGrid,
        {
          opacity: 0,
          y: 30
        },
        {
          opacity: 1,
          y: 0,
          duration: 0.8,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: statsGrid,
            start: 'top 80%',
            once: true,
            onEnter: () => animateCounters()
          }
        }
      );
    }

    // CTA section
    const ctaSection = document.querySelector('.cta-section[data-scroll-reveal]');
    if (ctaSection) {
      gsap.fromTo(ctaSection.querySelector('.cta-content'),
        {
          opacity: 0,
          y: 40,
          scale: 0.98
        },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          duration: 0.8,
          ease: 'power2.out',
          scrollTrigger: {
            trigger: ctaSection,
            start: 'top 80%',
            once: true
          }
        }
      );
    }
  }

  /**
   * Parallax Background Effects
   * Subtle depth movement on scroll
   */
  function initParallaxEffects() {
    // Hero background parallax
    const heroBg = document.querySelector('.hero-bg-pattern');
    if (heroBg) {
      gsap.to(heroBg, {
        yPercent: 30,
        ease: 'none',
        scrollTrigger: {
          trigger: '.hero',
          start: 'top top',
          end: 'bottom top',
          scrub: 1
        }
      });
    }

    // Stats section subtle parallax
    const statsSection = document.querySelector('.stats-section');
    if (statsSection) {
      gsap.to(statsSection, {
        backgroundPosition: '50% 100%',
        ease: 'none',
        scrollTrigger: {
          trigger: statsSection,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 1
        }
      });
    }

    // Pillar cards subtle float on scroll
    gsap.utils.toArray('.pillar-card').forEach((card, index) => {
      const direction = index % 2 === 0 ? 1 : -1;
      gsap.to(card, {
        y: direction * 10,
        ease: 'none',
        scrollTrigger: {
          trigger: card,
          start: 'top bottom',
          end: 'bottom top',
          scrub: 2
        }
      });
    });
  }

  /**
   * Animated Number Counters
   * Count up effect for statistics
   */
  function animateCounters() {
    const counters = document.querySelectorAll('[data-count]');
    
    counters.forEach(counter => {
      const target = parseInt(counter.getAttribute('data-count'), 10);
      
      gsap.to(counter, {
        textContent: target,
        duration: 2,
        ease: 'power1.out',
        snap: { textContent: 1 },
        onUpdate: function() {
          counter.textContent = Math.round(this.targets()[0].textContent);
        }
      });
    });
  }

  /**
   * Mobile Navigation Toggle
   */
  function initMobileNav() {
    const navToggle = document.querySelector('.nav-toggle');
    const navMobile = document.querySelector('.nav-mobile');

    if (navToggle && navMobile) {
      navToggle.addEventListener('click', function() {
        const isOpen = navMobile.classList.contains('open');
        
        if (!isOpen) {
          navMobile.classList.add('open');
          navToggle.setAttribute('aria-expanded', 'true');
          
          // Animate mobile menu items
          gsap.fromTo(navMobile.querySelectorAll('.nav-link'),
            { opacity: 0, x: -20 },
            { 
              opacity: 1, 
              x: 0, 
              duration: 0.3, 
              stagger: 0.05,
              ease: 'power2.out'
            }
          );
        } else {
          navMobile.classList.remove('open');
          navToggle.setAttribute('aria-expanded', 'false');
        }
      });

      // Close mobile nav when clicking outside
      document.addEventListener('click', function(event) {
        if (!navToggle.contains(event.target) && !navMobile.contains(event.target)) {
          navMobile.classList.remove('open');
          navToggle.setAttribute('aria-expanded', 'false');
        }
      });

      // Close on escape key
      document.addEventListener('keydown', function(event) {
        if (event.key === 'Escape' && navMobile.classList.contains('open')) {
          navMobile.classList.remove('open');
          navToggle.setAttribute('aria-expanded', 'false');
          navToggle.focus();
        }
      });
    }
  }

  /**
   * Smooth scroll for anchor links
   */
  function initSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
      anchor.addEventListener('click', function(e) {
        const href = this.getAttribute('href');
        if (href === '#') return;
        
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          gsap.to(window, {
            duration: 0.8,
            scrollTo: { y: target, offsetY: 80 },
            ease: 'power2.inOut'
          });
        }
      });
    });
  }

  // Initialize when DOM is ready
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAnimations);
  } else {
    initAnimations();
  }

  // Export for potential external use
  window.CivicResolve = window.CivicResolve || {};
  window.CivicResolve.animations = {
    init: initAnimations,
    refreshScrollTriggers: function() {
      if (typeof ScrollTrigger !== 'undefined') {
        ScrollTrigger.refresh();
      }
    }
  };

})();
