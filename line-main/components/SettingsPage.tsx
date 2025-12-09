import React, { useEffect, useState } from 'react';
import { supabase, clearConfig } from '../supabaseClient';
import { ArrowLeft, Save, Activity, AlertTriangle, CheckCircle } from 'lucide-react';
import LineIntegration from './Settings/LineIntegration';
import WooCommerceIntegration from './Settings/WooCommerceIntegration';
import WooCommerceInstructions from './Settings/WooCommerceInstructions';
import AiCopilotSettings from './Settings/AiCopilotSettings';
import StorageManagement from './Settings/StorageManagement';

interface SettingsPageProps {
  onNavigateBack: () => void;
}

const SettingsPage: React.FC<SettingsPageProps> = ({ onNavigateBack }) => {
  // LINE State
  const [lineAccessToken, setLineAccessToken] = useState('');
  const [lineChannelSecret, setLineChannelSecret] = useState('');

  // WooCommerce State
  const [wooUrl, setWooUrl] = useState('');
  const [wooKey, setWooKey] = useState('');
  const [wooSecret, setWooSecret] = useState('');
  const [woocommercePrompt, setWooCommercePrompt] = useState('');

  // AI Copilot State
  const [systemPrompt, setSystemPrompt] = useState('');

  // Storage Manager State
  const [cleaning, setCleaning] = useState(false);
  const [cleanupResult, setCleanupResult] = useState<string | null>(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // We are now using Vercel API routes
  const webhookUrl = `${window.location.origin}/api/webhook`;

  // Basic check for DB connection
  const [isDbConnected, setIsDbConnected] = useState(false);

  useEffect(() => {
    const fetchConfig = async () => {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('bot_config')
        .select('*')
        .eq('id', 1)
        .single();

      if (error) {
        console.warn("Could not fetch bot_config:", error);
        if (error.message.includes("does not exist") || error.message.includes("column")) {
          setError("Database outdated. Please run the SQL in README.md.");
        }
      } else if (data) {
        setLineAccessToken(data.line_channel_access_token || '');
        setLineChannelSecret(data.line_channel_secret || '');
        setWooUrl(data.woocommerce_url || '');
        setWooKey(data.woocommerce_key || '');
        setWooSecret(data.woocommerce_secret || '');
        setWooCommercePrompt(data.woocommerce_prompt || '');
        setSystemPrompt(data.system_prompt || '');
        setIsDbConnected(true);
      }
      setLoading(false);
    };

    fetchConfig();
  }, []);

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccessMsg(null);

    const updates = {
      id: 1,
      line_channel_access_token: lineAccessToken,
      line_channel_secret: lineChannelSecret,
      woocommerce_url: wooUrl,
      woocommerce_key: wooKey,
      woocommerce_secret: wooSecret,
      woocommerce_prompt: woocommercePrompt,
      system_prompt: systemPrompt,
      updated_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('bot_config')
      .upsert(updates);

    if (error) {
      setError(error.message);
    } else {
      setSuccessMsg("Configuration saved successfully.");
      setTimeout(() => setSuccessMsg(null), 3000);
    }
    setSaving(false);
  };

  const handleCleanupStorage = async () => {
    if (!confirm("This will delete all media files (images, audio) older than 30 days to free up space. Continue?")) return;

    setCleaning(true);
    setCleanupResult(null);

    try {
      const response = await fetch('/api/cleanup-storage', { method: 'POST' });
      const data = await response.json();
      if (response.ok) {
        setCleanupResult(data.message);
      } else {
        setCleanupResult(`Error: ${data.error}`);
      }
    } catch (e: any) {
      setCleanupResult(`Network Error: ${e.message}`);
    } finally {
      setCleaning(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white/80 backdrop-blur-md px-6 py-4 sticky top-0 z-20 shadow-sm">
        <div className="flex items-center gap-4">
          <button
            onClick={onNavigateBack}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-800">Settings</h1>
            <p className="text-xs text-slate-500">Manage your bot's connections and behavior</p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full bg-slate-100 border border-slate-200">
          <Activity size={14} className={isDbConnected ? "text-green-500" : "text-slate-400"} />
          <span className="text-slate-600">{isDbConnected ? "Database Connected" : "Connecting..."}</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl p-6 space-y-8 pb-32">

        {/* Error Banner */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 animate-in slide-in-from-top-2">
            <AlertTriangle className="text-red-600 shrink-0" />
            <div>
              <h3 className="font-bold text-red-700">Configuration Error</h3>
              <p className="text-sm text-red-600">{error}</p>
            </div>
          </div>
        )}

        <LineIntegration
          webhookUrl={webhookUrl}
          accessToken={lineAccessToken}
          channelSecret={lineChannelSecret}
          onAccessTokenChange={setLineAccessToken}
          onChannelSecretChange={setLineChannelSecret}
          copyToClipboard={copyToClipboard}
        />

        <WooCommerceIntegration
          wooUrl={wooUrl}
          wooKey={wooKey}
          wooSecret={wooSecret}
          onWooUrlChange={setWooUrl}
          onWooKeyChange={setWooKey}
          onWooSecretChange={setWooSecret}
        />

        <WooCommerceInstructions
          woocommercePrompt={woocommercePrompt}
          onWooCommercePromptChange={setWooCommercePrompt}
        />

        <AiCopilotSettings
          systemPrompt={systemPrompt}
          onSystemPromptChange={setSystemPrompt}
        />

        <StorageManagement
          cleaning={cleaning}
          cleanupResult={cleanupResult}
          onCleanup={handleCleanupStorage}
        />

        {/* Sticky Save Bar */}
        <div className="fixed bottom-6 left-1/2 transform -translate-x-1/2 w-full max-w-4xl px-6 z-30">
          <div className="bg-slate-900/90 backdrop-blur-md text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between border border-white/10">
            <div className="flex-1 pl-2">
              {successMsg && (
                <span className="flex items-center gap-2 text-sm font-bold text-green-400 animate-in fade-in slide-in-from-bottom-2">
                  <CheckCircle size={16} /> {successMsg}
                </span>
              )}
            </div>
            <button
              onClick={handleSave}
              disabled={saving || loading}
              className="flex items-center gap-2 rounded-xl bg-primary-600 px-6 py-2.5 font-bold text-white shadow-lg transition-all hover:scale-105 hover:bg-primary-500 hover:shadow-primary-500/30 disabled:opacity-50 disabled:scale-100 disabled:shadow-none"
            >
              <Save size={18} />
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>

        <div className="flex justify-center pt-8">
          <button
            onClick={clearConfig}
            className="text-xs font-medium text-red-500 hover:text-red-600 hover:underline transition-colors"
          >
            Disconnect from Supabase
          </button>
        </div>

      </main>
    </div>
  );
};

export default SettingsPage;