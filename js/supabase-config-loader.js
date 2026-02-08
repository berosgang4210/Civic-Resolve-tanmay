/**
 * Supabase Configuration Loader
 * Loads Supabase configuration from environment or server
 * This script should be loaded before auth.js
 */

(function() {
  'use strict';

  // Try to get config from server endpoint
  async function loadConfig() {
    try {
      // Try to fetch config from server
      const response = await fetch('/api/config/supabase');
      if (response.ok) {
        const config = await response.json();
        window.__SUPABASE_URL__ = config.url;
        window.__SUPABASE_ANON_KEY__ = config.anonKey;
        return;
      }
    } catch (error) {
      console.warn('Could not fetch Supabase config from server:', error);
    }

    // Fallback: try to get from meta tags (if set in HTML)
    const urlMeta = document.querySelector('meta[name="supabase-url"]');
    const keyMeta = document.querySelector('meta[name="supabase-anon-key"]');
    
    if (urlMeta && keyMeta) {
      window.__SUPABASE_URL__ = urlMeta.getAttribute('content');
      window.__SUPABASE_ANON_KEY__ = keyMeta.getAttribute('content');
      return;
    }

    // Last resort: check if already set
    if (!window.__SUPABASE_URL__ || !window.__SUPABASE_ANON_KEY__) {
      console.warn('Supabase configuration not found. Please set SUPABASE_URL and SUPABASE_ANON_KEY environment variables or meta tags.');
    }
  }

  // Load Supabase client library from CDN
  function loadSupabaseClient() {
    return new Promise((resolve, reject) => {
      if (window.supabase) {
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.39.0/dist/umd/supabase.min.js';
      script.onload = () => {
        if (window.supabase) {
          resolve();
        } else {
          reject(new Error('Supabase client failed to load'));
        }
      };
      script.onerror = () => reject(new Error('Failed to load Supabase client library'));
      document.head.appendChild(script);
    });
  }

  // Initialize
  (async function() {
    try {
      await loadConfig();
      await loadSupabaseClient();
      
      // Create Supabase client if config is available
      if (window.__SUPABASE_URL__ && window.__SUPABASE_ANON_KEY__ && window.supabase) {
        window.supabaseClient = window.supabase.createClient(
          window.__SUPABASE_URL__,
          window.__SUPABASE_ANON_KEY__
        );
        // Dispatch event to notify that Supabase is ready
        window.dispatchEvent(new CustomEvent('supabaseReady'));
      } else {
        console.warn('Supabase configuration incomplete');
        window.dispatchEvent(new CustomEvent('supabaseReady'));
      }
    } catch (error) {
      console.error('Error initializing Supabase:', error);
      window.dispatchEvent(new CustomEvent('supabaseReady'));
    }
  })();
})();
