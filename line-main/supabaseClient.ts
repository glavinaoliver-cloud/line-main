import { createClient } from '@supabase/supabase-js';

const env = (import.meta as any).env || {};
let supabaseUrl = env.VITE_SUPABASE_URL;
let supabaseAnonKey = env.VITE_SUPABASE_ANON_KEY;

// --- Runtime Configuration for Preview Environments ---
// If env vars are missing (common in previews), check localStorage.
if (!supabaseUrl) {
  supabaseUrl = localStorage.getItem('VITE_SUPABASE_URL') || '';
}
if (!supabaseAnonKey) {
  supabaseAnonKey = localStorage.getItem('VITE_SUPABASE_ANON_KEY') || '';
}

export const isConfigured = !!(supabaseUrl && supabaseAnonKey);

export const saveConfig = (url: string, key: string) => {
  localStorage.setItem('VITE_SUPABASE_URL', url.trim());
  localStorage.setItem('VITE_SUPABASE_ANON_KEY', key.trim());
  window.location.reload();
};

export const clearConfig = () => {
  localStorage.removeItem('VITE_SUPABASE_URL');
  localStorage.removeItem('VITE_SUPABASE_ANON_KEY');
  window.location.reload();
};

// Fallback to user's project to prevent crash, but isConfigured will be false without Key
export const supabase = createClient(
  supabaseUrl || 'https://plogeelameosqndauwey.supabase.co',
  supabaseAnonKey || 'placeholder'
);