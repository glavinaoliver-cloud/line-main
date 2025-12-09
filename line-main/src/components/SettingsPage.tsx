import React, { useEffect, useState } from 'react';
import { supabase, clearConfig } from '../supabaseClient';
import { ArrowLeft, Save, Activity, MessageSquare, Copy, Eye, EyeOff, AlertTriangle, ShoppingBag, Globe } from 'lucide-react';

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
  const [showWooSecret, setShowWooSecret] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [showSecret, setShowSecret] = useState(false);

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
      updated_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('bot_config')
      .upsert(updates);

    if (error) {
      setError(error.message);
    } else {
      setSuccessMsg("Configuration saved successfully.");
    }
    setSaving(false);
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    alert("Copied to clipboard!");
  };

  return (
    <div className="flex min-h-screen flex-col bg-gray-50 text-gray-900">
      {/* Header */}
      <header className="flex items-center justify-between border-b bg-white px-6 py-4 shadow-sm sticky top-0 z-10">
        <div className="flex items-center gap-4">
          <button 
            onClick={onNavigateBack}
            className="flex h-10 w-10 items-center justify-center rounded-full bg-gray-100 text-gray-600 hover:bg-gray-200"
          >
            <ArrowLeft size={20} />
          </button>
          <h1 className="text-xl font-bold">Connection Settings</h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-gray-400">
          <Activity size={14} className={isDbConnected ? "text-green-500" : "text-gray-400"} />
          <span>{isDbConnected ? "Database Connected" : "Connecting..."}</span>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl p-6 space-y-8 pb-20">
        
        {/* Error Banner */}
        {error && (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3">
                <AlertTriangle className="text-red-600 shrink-0" />
                <div>
                    <h3 className="font-bold text-red-700">Error</h3>
                    <p className="text-sm text-red-600">{error}</p>
                </div>
            </div>
        )}

        {/* 1. LINE Integration */}
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-100 text-green-600">
              <MessageSquare size={20} />
            </div>
            <div>
              <h2 className="font-semibold text-gray-800">LINE Integration</h2>
              <p className="text-sm text-gray-500">Configure your LINE Bot credentials.</p>
            </div>
          </div>

          <div className="space-y-6">
            {/* Webhook URL Display */}
            <div className="rounded-lg bg-gray-50 p-4 border border-gray-200">
              <label className="mb-1 block text-xs font-bold text-gray-500 uppercase tracking-wider">Your Webhook URL</label>
              <div className="flex items-center gap-2">
                <code className="flex-1 overflow-x-auto rounded bg-white p-2 text-sm font-mono border border-gray-300 text-gray-700">
                  {webhookUrl}
                </code>
                <button 
                  onClick={() => copyToClipboard(webhookUrl)}
                  className="rounded p-2 text-gray-500 hover:bg-gray-200 hover:text-gray-700"
                  title="Copy URL"
                >
                  <Copy size={18} />
                </button>
              </div>
              <p className="mt-2 text-xs text-gray-400">
                Paste this URL into the <strong>Messaging API</strong> settings in the LINE Developers Console.
              </p>
            </div>

            {/* Access Token Input */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Channel Access Token (Long-lived)</label>
              <textarea
                value={lineAccessToken}
                onChange={(e) => setLineAccessToken(e.target.value)}
                rows={3}
                placeholder="ey..."
                className="w-full rounded-lg border border-gray-300 p-3 font-mono text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
              />
            </div>

            {/* Secret Input */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Channel Secret</label>
              <div className="relative">
                <input
                  type={showSecret ? "text" : "password"}
                  value={lineChannelSecret}
                  onChange={(e) => setLineChannelSecret(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 p-3 pr-10 font-mono text-sm focus:border-green-500 focus:outline-none focus:ring-1 focus:ring-green-500"
                />
                <button
                  type="button"
                  onClick={() => setShowSecret(!showSecret)}
                  className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                >
                  {showSecret ? <EyeOff size={18} /> : <Eye size={18} />}
                </button>
              </div>
            </div>
          </div>
        </section>

        {/* 2. WooCommerce Integration */}
        <section className="rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
          <div className="mb-6 flex items-center gap-3 border-b border-gray-100 pb-4">
            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-purple-100 text-purple-600">
              <ShoppingBag size={20} />
            </div>
            <div>
              <h2 className="font-semibold text-gray-800">WooCommerce Integration</h2>
              <p className="text-sm text-gray-500">Allow AI to check orders and stock status.</p>
            </div>
          </div>

          <div className="space-y-6">
            
            {/* Shop URL */}
            <div>
              <label className="mb-2 block text-sm font-medium text-gray-700">Shop URL</label>
              <div className="relative">
                <input
                  type="url"
                  value={wooUrl}
                  onChange={(e) => setWooUrl(e.target.value)}
                  placeholder="https://myshop.com"
                  className="w-full rounded-lg border border-gray-300 p-3 pl-10 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
                />
                <Globe className="absolute left-3 top-3.5 text-gray-400" size={18}/>
              </div>
              <p className="mt-1 text-xs text-gray-400">The homepage of your WordPress/WooCommerce site.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Consumer Key */}
                <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">Consumer Key (ck_...)</label>
                    <input
                        type="text"
                        value={wooKey}
                        onChange={(e) => setWooKey(e.target.value)}
                        placeholder="ck_1234..."
                        className="w-full rounded-lg border border-gray-300 p-3 focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500 font-mono text-sm"
                    />
                </div>

                {/* Consumer Secret */}
                <div>
                    <label className="mb-2 block text-sm font-medium text-gray-700">Consumer Secret (cs_...)</label>
                    <div className="relative">
                        <input
                        type={showWooSecret ? "text" : "password"}
                        value={wooSecret}
                        onChange={(e) => setWooSecret(e.target.value)}
                        placeholder="cs_1234..."
                        className="w-full rounded-lg border border-gray-300 p-3 pr-10 font-mono text-sm focus:border-purple-500 focus:outline-none focus:ring-1 focus:ring-purple-500"
                        />
                        <button
                        type="button"
                        onClick={() => setShowWooSecret(!showWooSecret)}
                        className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                        >
                        {showWooSecret ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                    </div>
                </div>
            </div>
            <p className="text-xs text-gray-500">
                Generate these in <strong>WooCommerce &gt; Settings &gt; Advanced &gt; REST API</strong>. Give them "Read" permission.
            </p>
          </div>
        </section>

        {/* Sticky Save Bar */}
        <div className="fixed bottom-0 left-0 right-0 border-t bg-white/80 p-4 backdrop-blur-sm z-20">
          <div className="mx-auto flex max-w-4xl items-center justify-between">
             <div className="flex-1">
                {successMsg && <span className="text-sm text-green-600 font-medium">{successMsg}</span>}
             </div>
             <button
                onClick={handleSave}
                disabled={saving || loading}
                className="flex items-center gap-2 rounded-lg bg-blue-600 px-8 py-3 font-bold text-white shadow-lg transition-transform hover:scale-105 hover:bg-blue-700 disabled:opacity-50 disabled:scale-100"
              >
                <Save size={18} />
                {saving ? 'Saving...' : 'Save All Changes'}
              </button>
          </div>
        </div>

        <div className="flex justify-center pt-8">
             <button 
              onClick={clearConfig}
              className="text-sm text-red-500 hover:underline"
            >
              Disconnect from Supabase
            </button>
        </div>

      </main>
    </div>
  );
};

export default SettingsPage;