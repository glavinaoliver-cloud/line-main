import { createClient } from '@supabase/supabase-js';

// Get env vars (works in Vite frontend and Vercel backend usually via process.env fallback)
const getEnv = (key: string) => {
    // @ts-ignore
    if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env[key]) {
        // @ts-ignore
        return import.meta.env[key];
    }
    // Fallback for Node.js environment (backend)
    if (typeof process !== 'undefined' && process.env && process.env[key]) {
        return process.env[key];
    }
    // Fallback for generic Vercel envs without VITE_ prefix if standard key passed
    const standardKey = key.replace('VITE_', '');
    if (typeof process !== 'undefined' && process.env && process.env[standardKey]) {
        return process.env[standardKey];
    }
    return '';
};

let supabaseUrl = getEnv('VITE_SUPABASE_URL');
let supabaseAnonKey = getEnv('VITE_SUPABASE_ANON_KEY');

// LocalStorage fallback for frontend preview
if (typeof window !== 'undefined') {
    if (!supabaseUrl) supabaseUrl = localStorage.getItem('VITE_SUPABASE_URL') || '';
    if (!supabaseAnonKey) supabaseAnonKey = localStorage.getItem('VITE_SUPABASE_ANON_KEY') || '';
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

// Default client
export const supabase = createClient(
  supabaseUrl || 'https://placeholder.supabase.co',
  supabaseAnonKey || 'placeholder'
);