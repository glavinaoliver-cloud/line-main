import React, { useState, useEffect } from 'react';
import { supabase, isConfigured, saveConfig } from './supabaseClient';
import { Session } from '@supabase/supabase-js';
import LoginPage from './components/LoginPage';
import Dashboard from './components/Dashboard';
import SettingsPage from './components/SettingsPage';
import KnowledgeBasePage from './components/KnowledgeBasePage';
import { Database, Key, AlertTriangle } from 'lucide-react';

const App: React.FC = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [currentView, setCurrentView] = useState<'dashboard' | 'settings' | 'knowledge'>('dashboard');
  
  // Setup State - Default to the user's project URL
  const [urlInput, setUrlInput] = useState('https://plogeelameosqndauwey.supabase.co');
  const [keyInput, setKeyInput] = useState('');
  const [configError, setConfigError] = useState<string | null>(null);

  useEffect(() => {
    if (!isConfigured) {
      setLoading(false);
      return;
    }

    // Safely check session
    supabase.auth.getSession()
      .then(({ data: { session } }) => {
        setSession(session);
        setLoading(false);
      })
      .catch(err => {
        console.error("Auth init error:", err);
        setLoading(false);
      });

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
    });

    return () => subscription.unsubscribe();
  }, []);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    setConfigError(null);

    // Basic Validation: prevent common mistake of using Vercel URL
    if (urlInput.includes('vercel.app') || !urlInput.includes('supabase.co')) {
        setConfigError("Invalid URL. Please use your Supabase Project URL (e.g., https://xyz.supabase.co), NOT your Vercel App URL.");
        return;
    }

    if (urlInput && keyInput) {
      saveConfig(urlInput, keyInput);
    }
  };

  // 1. Show Loading
  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-gray-50">
        <div className="animate-pulse text-xl font-medium text-gray-500">Loading Kefir Link...</div>
      </div>
    );
  }

  // 2. Show Configuration Screen (if env vars missing)
  if (!isConfigured) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-100 p-4">
        <div className="w-full max-w-md rounded-xl bg-white p-8 shadow-xl">
          <div className="mb-6 flex flex-col items-center text-center">
            <div className="mb-2 flex h-14 w-14 items-center justify-center rounded-full bg-orange-100 text-orange-600">
              <Database size={28} />
            </div>
            <h1 className="text-xl font-bold text-gray-800">Connect to Supabase</h1>
            <p className="text-sm text-gray-500 mt-2">
              Please enter your Supabase details to connect the dashboard.
            </p>
          </div>

          <form onSubmit={handleSaveConfig} className="space-y-4">
            {configError && (
                <div className="flex items-start gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-600 border border-red-200">
                    <AlertTriangle size={16} className="mt-0.5 shrink-0"/>
                    <span>{configError}</span>
                </div>
            )}
            
            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Project URL</label>
              <input
                type="text"
                required
                className="w-full rounded-lg border border-gray-300 p-2.5 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                placeholder="https://your-project.supabase.co"
                value={urlInput}
                onChange={(e) => setUrlInput(e.target.value)}
              />
              <p className="mt-1 text-xs text-gray-400">Found in Supabase: Settings &gt; API</p>
            </div>

            <div>
              <label className="mb-1 block text-sm font-medium text-gray-700">Anon Key</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  className="w-full rounded-lg border border-gray-300 p-2.5 pl-10 focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  placeholder="eyJhbGciOiJIUzI1NiIsInR..."
                  value={keyInput}
                  onChange={(e) => setKeyInput(e.target.value)}
                />
                <Key className="absolute left-3 top-3 h-5 w-5 text-gray-400" />
              </div>
            </div>

            <button
              type="submit"
              className="w-full rounded-lg bg-blue-600 py-2.5 font-medium text-white transition-colors hover:bg-blue-700"
            >
              Save & Connect
            </button>
          </form>
          
        </div>
      </div>
    );
  }

  // 3. Main App
  return (
    <div className="min-h-screen bg-gray-100 text-gray-900 font-sans">
      {!session ? (
        <LoginPage />
      ) : currentView === 'dashboard' ? (
        <Dashboard 
          session={session} 
          onNavigateSettings={() => setCurrentView('settings')}
          onNavigateKnowledge={() => setCurrentView('knowledge')}
        />
      ) : currentView === 'settings' ? (
        <SettingsPage 
          onNavigateBack={() => setCurrentView('dashboard')} 
        />
      ) : (
        <KnowledgeBasePage 
          onNavigateBack={() => setCurrentView('dashboard')}
        />
      )}
    </div>
  );
};

export default App;