/**
 * Supabase Configuration
 * Compatible with both local development and Vercel deployment
 */

// Default Supabase credentials (can be overridden by environment variables)
const DEFAULT_SUPABASE_URL = 'https://wkihcwhwvfmbsuexifkc.supabase.co';
const DEFAULT_SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndraWhjd2h3dmZtYnN1ZXhpZmtjIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjkzNDAzMzksImV4cCI6MjA4NDkxNjMzOX0.Q7Oaw-sEDjejMDza0mIJyJ3GSYC8WL62I3UlEy7VBdQ';
const DEFAULT_SUPABASE_SERVICE_ROLE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6IndraWhjd2h3dmZtYnN1ZXhpZmtjIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc2OTM0MDMzOSwiZXhwIjoyMDg0OTE2MzM5fQ.JmzvIwq5MAbLtYPHf_neeUIHe560ffEUNHD_LviBltw';

// Get Supabase URL and API Key from environment variables or use defaults
// In Vercel, these should be set as environment variables
// In local development, use .env file (not committed to git) or defaults
const getSupabaseConfig = () => {
  // Check for environment variables first, then use defaults
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || 
                      process.env.VITE_SUPABASE_URL || 
                      process.env.SUPABASE_URL ||
                      (typeof globalThis !== 'undefined' && (globalThis as any).__SUPABASE_URL__) ||
                      DEFAULT_SUPABASE_URL;

  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || 
                          process.env.VITE_SUPABASE_ANON_KEY || 
                          process.env.SUPABASE_ANON_KEY ||
                          (typeof globalThis !== 'undefined' && (globalThis as any).__SUPABASE_ANON_KEY__) ||
                          DEFAULT_SUPABASE_ANON_KEY;

  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || 
                                  DEFAULT_SUPABASE_SERVICE_ROLE_KEY;

  return {
    url: supabaseUrl,
    anonKey: supabaseAnonKey,
    serviceRoleKey: supabaseServiceRoleKey,
  };
};

// Export config for use in both client and server
export const supabaseConfig = getSupabaseConfig();

// For Node.js/Server-side usage
export const getSupabaseUrl = () => supabaseConfig.url;
export const getSupabaseAnonKey = () => supabaseConfig.anonKey;
export const getSupabaseServiceRoleKey = () => supabaseConfig.serviceRoleKey;

// For client-side usage (browser)
if (typeof window !== 'undefined') {
  (window as any).__SUPABASE_CONFIG__ = supabaseConfig;
}
