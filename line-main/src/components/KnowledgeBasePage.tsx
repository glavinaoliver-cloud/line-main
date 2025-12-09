import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { ArrowLeft, Save, Terminal, AlertTriangle, BookOpen, RotateCcw, Zap, Info, Sparkles, Cpu, Layers } from 'lucide-react';

// This MUST match the backup knowledge in api/webhook.ts
const DEFAULT_KNOWLEDGE = `
# IDENTITY
You are the AI Assistant for "Kefir Link". You are helpful, polite, and efficient.

# BEHAVIOR RULES
- **General Chat:** Answer greetings and small talk naturally.
- **Business Queries:** strict adherence to the **KNOWLEDGE BASE** below.
- **Unknowns:** If a business question is NOT answered below, do NOT guess. Use the 'escalate' tool.

# KNOWLEDGE BASE
[No data yet. Use the AI Architect to generate this section.]

# ESCALATION POLICY
Escalate immediately if:
1. User is angry or abusive.
2. User asks for "human" or "agent".
3. Complex issues regarding refunds or specific order tracking.
`;

interface KnowledgeBasePageProps {
  onNavigateBack: () => void;
}

const KnowledgeBasePage: React.FC<KnowledgeBasePageProps> = ({ onNavigateBack }) => {
  const [systemPrompt, setSystemPrompt] = useState('');
  
  // Architect State
  const [architectInput, setArchitectInput] = useState('');
  const [isArchitectWorking, setIsArchitectWorking] = useState(false);
  
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Gemini Token Heuristic: ~4 characters per token
  const estimatedTokens = Math.ceil(systemPrompt.length / 4);
  const CACHE_THRESHOLD = 32768; // Gemini API minimum for context caching

  useEffect(() => {
    const fetchConfig = async () => {
      setLoading(true);
      setError(null);
      
      const { data, error } = await supabase
        .from('bot_config')
        .select('system_instruction')
        .eq('id', 1)
        .single();

      if (error) {
        console.warn("Could not fetch bot_config:", error);
        if (error.code !== 'PGRST116') {
             setError("Database error. Please check your connection.");
        }
        setSystemPrompt(DEFAULT_KNOWLEDGE);
      } else if (data) {
        setSystemPrompt(data.system_instruction || DEFAULT_KNOWLEDGE);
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
      system_instruction: systemPrompt,
      updated_at: new Date().toISOString()
    };

    const { error } = await supabase
      .from('bot_config')
      .upsert(updates);

    if (error) {
      setError(error.message);
    } else {
      setSuccessMsg("Knowledge base updated successfully.");
      setTimeout(() => setSuccessMsg(null), 3000);
    }
    setSaving(false);
  };

  const handleReset = () => {
    if (confirm("Reset to default structure? This will overwrite your current edits.")) {
      setSystemPrompt(DEFAULT_KNOWLEDGE);
      setSuccessMsg("Reset to default template.");
    }
  };

  const handleArchitectBuild = async () => {
      if (!architectInput.trim()) {
          alert("Please enter some raw notes, product info, or rules first.");
          return;
      }
      
      setIsArchitectWorking(true);
      try {
          const response = await fetch('/api/optimize-prompt', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ 
                  rawInput: architectInput,
                  currentPrompt: systemPrompt
              })
          });

          if (!response.ok) {
              const err = await response.json();
              throw new Error(err.error || "Failed to generate");
          }

          const data = await response.json();
          setSystemPrompt(data.optimizedText);
          setSuccessMsg("AI Architect has restructured your Knowledge Base!");
      } catch (e: any) {
          alert("Architect Error: " + e.message);
      } finally {
          setIsArchitectWorking(false);
      }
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
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-purple-100 text-purple-600">
                <BookOpen size={18} />
            </div>
            <h1 className="text-xl font-bold">AI Brain & Knowledge</h1>
          </div>
        </div>
        
        <div className="flex gap-2">
            <button 
                onClick={handleReset}
                className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm font-medium text-gray-600 hover:bg-gray-50"
                title="Restore Default Logic"
            >
                <RotateCcw size={16} />
                Reset
            </button>
            <button
                onClick={handleSave}
                disabled={saving || loading}
                className="flex items-center gap-2 rounded-lg bg-purple-600 px-4 py-2 text-sm font-bold text-white shadow-md transition-transform hover:scale-105 hover:bg-purple-700 disabled:opacity-50 disabled:scale-100"
            >
                <Save size={16} />
                {saving ? 'Saving...' : 'Save Changes'}
            </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-7xl p-6 space-y-8 pb-20">
        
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

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 h-[calc(100vh-180px)]">
            
            {/* COLUMN 1: AI Architect (Input) */}
            <div className="lg:col-span-4 flex flex-col gap-4">
                <div className="rounded-xl bg-gradient-to-br from-indigo-600 to-purple-700 p-6 text-white shadow-lg flex flex-col h-full">
                    <div className="flex items-center gap-2 mb-4">
                        <Cpu size={24} className="text-purple-200" />
                        <div>
                            <h2 className="font-bold text-lg">AI Architect</h2>
                            <p className="text-xs text-purple-200">Knowledge Base Builder</p>
                        </div>
                    </div>
                    
                    <p className="text-sm text-purple-100 mb-4 leading-relaxed">
                        Don't write the prompt manually. Paste your messy notes, website copy, pricing list, or policies below. The Architect will restructure it into the most efficient format for the bot.
                    </p>

                    <textarea 
                        value={architectInput}
                        onChange={(e) => setArchitectInput(e.target.value)}
                        className="flex-1 w-full rounded-lg bg-white/10 border border-white/20 p-3 text-sm text-white placeholder-purple-200 focus:outline-none focus:ring-2 focus:ring-white/50 resize-none mb-4"
                        placeholder="Paste raw data here...&#10;- Kefir is $120&#10;- Shipping is $160&#10;- We don't ship Sundays&#10;- If user is angry, escalate..."
                    />

                    <button 
                        onClick={handleArchitectBuild}
                        disabled={isArchitectWorking}
                        className="w-full flex items-center justify-center gap-2 rounded-lg bg-white py-3 text-sm font-bold text-purple-700 hover:bg-purple-50 transition-colors disabled:opacity-70"
                    >
                        {isArchitectWorking ? <Sparkles size={18} className="animate-spin"/> : <Sparkles size={18} />}
                        {isArchitectWorking ? "Architecting..." : "Auto-Structure Knowledge"}
                    </button>
                </div>
            </div>

            {/* COLUMN 2: Main Editor (Output) */}
            <div className="lg:col-span-8 h-full">
                <section className="rounded-xl border border-gray-200 bg-white shadow-sm h-full flex flex-col overflow-hidden">
                    <div className="flex items-center justify-between border-b border-gray-100 bg-gray-50 px-6 py-3">
                        <div className="flex items-center gap-2">
                            <Terminal size={18} className="text-gray-500" />
                            <h2 className="font-semibold text-gray-700 text-sm">System Instruction (Live)</h2>
                        </div>
                        <div className="flex items-center gap-3">
                             {successMsg && <span className="text-xs font-bold text-green-600 animate-pulse">{successMsg}</span>}
                             <span className="text-xs text-gray-400 border border-gray-200 bg-white px-2 py-1 rounded">Markdown Mode</span>
                        </div>
                    </div>

                    <div className="flex-1 relative">
                        <textarea
                            value={systemPrompt}
                            onChange={(e) => setSystemPrompt(e.target.value)}
                            disabled={loading}
                            className="absolute inset-0 w-full h-full resize-none p-6 font-mono text-sm leading-relaxed text-gray-800 focus:outline-none"
                            placeholder="Loading system prompt..."
                        />
                    </div>
                    
                    {/* Token Usage Footer */}
                    <div className="bg-white border-t border-gray-100 px-6 py-3 flex items-center justify-between text-xs text-gray-500">
                        <div className="flex items-center gap-2">
                           <Layers size={14} className={estimatedTokens > CACHE_THRESHOLD ? "text-purple-600" : "text-gray-400"} />
                           <span>
                               Token Count: <strong className="text-gray-700">{estimatedTokens.toLocaleString()}</strong>
                           </span>
                        </div>
                        <div className="flex items-center gap-1.5">
                            {estimatedTokens < CACHE_THRESHOLD ? (
                                <span className="flex items-center gap-1 text-gray-400">
                                    <Info size={12}/> Efficient Mode
                                </span>
                            ) : (
                                <span className="flex items-center gap-1 text-purple-600 font-bold bg-purple-50 px-2 py-1 rounded-full">
                                    <Zap size={12}/> Context Cache Active (High Performance)
                                </span>
                            )}
                        </div>
                    </div>
                </section>
            </div>
        </div>
      </main>
    </div>
  );
};

export default KnowledgeBasePage;