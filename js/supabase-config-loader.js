/**
 * Supabase Configuration Loader
 * Loads Supabase configuration from environment or server
 * This script should be loaded before auth.js
 */

(function () {
  'use strict';

  // Supabase public configuration
  // These are safe to embed client-side (protected by Row Level Security)
  var SUPABASE_URL = 'https://wkihcwhwvfmbsuexifkc.supabase.co';
  var SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndraWhjd2h3dmZtYnN1ZXhpZmtjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkzNDAzMzksImV4cCI6MjA4NDkxNjMzOX0.Q7Oaw-sEDjejMDza0mIJyJ3GSYC8WL62I3UlEy7VBdQ';

  async function loadConfig() {
    // Set Supabase credentials directly (works both on localhost and Vercel)
    window.__SUPABASE_URL__ = SUPABASE_URL;
    window.__SUPABASE_ANON_KEY__ = SUPABASE_ANON_KEY;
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
  (async function () {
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
