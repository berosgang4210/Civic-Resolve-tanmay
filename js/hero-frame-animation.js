/**
 * Civic-Resolve - Hero Video Animation
 * Scroll-based video playback control
 */

(function () {
    'use strict';

    let video;
    let isVideoReady = false;

    /**
     * Initialize the video animation
     */
    function init() {
        video = document.getElementById('hero-animation-video');
        if (!video) {
            console.warn('Hero animation video not found');
            return;
        }

        // Wait for video metadata to load
        video.addEventListener('loadedmetadata', () => {
            console.log('Video loaded, duration:', video.duration);

            // Pause video at first frame
            video.currentTime = 0;
            video.pause();
            isVideoReady = true;

            // Initialize scroll control
            initScrollControl();

            // Update immediately
            updateVideoOnScroll();
        });

        // Handle if metadata already loaded
        if (video.readyState >= 1) {
            console.log('Video already loaded, duration:', video.duration);
            video.currentTime = 0;
            video.pause();
            isVideoReady = true;
            initScrollControl();
            updateVideoOnScroll();
        }
    }

    /**
     * Initialize scroll-based video control
     */
    function initScrollControl() {
        const hero = document.querySelector('.hero');
        if (!hero) return;

        let ticking = false;

        function requestTick() {
            if (!ticking) {
                requestAnimationFrame(updateVideoOnScroll);
                ticking = true;
            }
        }

        // Listen to scroll events
        window.addEventListener('scroll', requestTick, { passive: true });
        window.addEventListener('resize', requestTick, { passive: true });

        console.log('Scroll control initialized');
    }

    /**
     * Update video based on scroll position
     */
    function updateVideoOnScroll() {
        if (!video || !isVideoReady || video.duration === 0) {
            return;
        }

        const hero = document.querySelector('.hero');
        if (!hero) return;

        // Get scroll position relative to hero section
        const heroRect = hero.getBoundingClientRect();
        const heroTop = heroRect.top;
        const heroHeight = heroRect.height;

        // Calculate scroll progress when hero is in viewport
        // Progress: 0 (hero at top of viewport) to 1 (hero scrolled past viewport)
        let scrollProgress = 0;

        if (heroTop > 0) {
            // Hero hasn't reached top yet - stay at start
            scrollProgress = 0;
        } else if (heroTop + heroHeight > 0) {
            // Hero is scrolling through viewport
            scrollProgress = Math.abs(heroTop) / heroHeight;
        } else {
            // Hero has scrolled past - stay at end
            scrollProgress = 1;
        }

        // Clamp progress between 0 and 1
        scrollProgress = Math.max(0, Math.min(1, scrollProgress));

        // Map scroll progress to video time
        const targetTime = scrollProgress * video.duration;

        // Update video currentTime directly for instant response
        try {
            video.currentTime = targetTime;
        } catch (e) {
            console.error('Error setting video currentTime:', e);
        }
    }

    // Initialize when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }

    // Export for debugging
    window.HeroVideoAnimation = {
        getVideo: () => video,
        getCurrentTime: () => video?.currentTime || 0,
        getDuration: () => video?.duration || 0,
        isReady: () => isVideoReady
    };

})();
