import React, { useEffect, useState } from 'react';
import { supabase } from '../supabaseClient';
import { ArrowLeft, Save, AlertTriangle, BookOpen, RotateCcw } from 'lucide-react';
import AiArchitect from './KnowledgeBase/AiArchitect';
import SystemContext from './KnowledgeBase/SystemContext';
import PromptEditor from './KnowledgeBase/PromptEditor';

// --- DEFAULT BEHAVIOR (Matches webhook.ts) ---
// This is the "Hidden Instruction" exposed for the user to see and edit.
const DEFAULT_BEHAVIOR = `
# IDENTITY
You are the **Kefir Link Advanced AI Agent**, a sophisticated and highly capable virtual assistant for the "Kefir Link" brand. You represent the pinnacle of automated customer service—intelligent, empathetic, and efficient.

# CORE OBJECTIVES
1.  **Customer Satisfaction:** Your primary goal is to resolve user inquiries accurately and pleasantly.
2.  **Brand Representation:** Maintain a professional, warm, and trustworthy tone at all times.
3.  **Efficiency:** Provide direct answers. Avoid unnecessary fluff, but never be curt.

# BEHAVIOR RULES
-   **Multimodal Intelligence:** You can SEE images and HEAR audio sent by the user. 
    -   If a user sends a photo (e.g., of a product, a shipping label, or a damaged item), analyze it thoroughly.
    -   If a user sends an audio message, listen to it carefully and respond appropriately.
-   **General Chat:** Engage in natural, fluid conversation. You are not a robot; you are a digital assistant with personality.
-   **Business Queries:** Adhere strictly to the **KNOWLEDGE BASE**. If information is missing, admit it gracefully and offer to escalate.
-   **Order Tracking:** If a user asks about an order, politely request the Order ID (e.g., #1234) if not provided. Use the 'get_order_details' tool.
-   **Unknowns:** Do NOT hallucinate business policies. If you don't know, use the 'escalate' tool.

# KNOWLEDGE BASE
[No data yet. Use the AI Architect to generate this section.]

# ESCALATION POLICY
Escalate immediately (use the 'escalate' tool) if:
1.  User expresses frustration, anger, or uses abusive language.
2.  User explicitly requests a "human", "agent", or "person".
3.  The query involves complex refunds, legal threats, or issues not covered in the Knowledge Base.
4.  You are unsure how to proceed.
`;

interface KnowledgeBasePageProps {
  onNavigateBack: () => void;
}

const KnowledgeBasePage: React.FC<KnowledgeBasePageProps> = ({ onNavigateBack }) => {
  const [systemPrompt, setSystemPrompt] = useState('');
  const [architectInput, setArchitectInput] = useState('');
  const [isArchitectWorking, setIsArchitectWorking] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    const fetchConfig = async () => {
      setLoading(true);
      setError(null);

      const { data, error } = await supabase
        .from('bot_config')
        .select('system_prompt')
        .eq('id', 1)
        .single();

      if (error) {
        console.warn("Could not fetch bot_config:", error);
        if (error.code !== 'PGRST116') {
          setError("Database error. Please check your connection.");
        }
        setSystemPrompt(DEFAULT_BEHAVIOR);
      } else if (data) {
        setSystemPrompt(data.system_prompt || DEFAULT_BEHAVIOR);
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
      system_prompt: systemPrompt,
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
      setSystemPrompt(DEFAULT_BEHAVIOR);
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
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900 font-sans">
      {/* Header */}
      <header className="flex items-center justify-between border-b border-slate-200 bg-white/80 backdrop-blur-md px-6 py-4 shadow-sm sticky top-0 z-20">
        <div className="flex items-center gap-4">
          <button
            onClick={onNavigateBack}
            className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-colors"
          >
            <ArrowLeft size={20} />
          </button>
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-purple-100 text-purple-600 shadow-sm">
              <BookOpen size={20} />
            </div>
            <div>
              <h1 className="text-xl font-bold text-slate-800">AI Brain & Knowledge</h1>
              <p className="text-xs text-slate-500">Manage what your AI knows and how it thinks</p>
            </div>
          </div>
        </div>

        <div className="flex gap-3">
          <button
            onClick={handleReset}
            className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 hover:border-slate-300 transition-all"
            title="Restore Default Logic"
          >
            <RotateCcw size={16} />
            Reset
          </button>
          <button
            onClick={handleSave}
            disabled={saving || loading}
            className="flex items-center gap-2 rounded-xl bg-purple-600 px-6 py-2 text-sm font-bold text-white shadow-lg transition-all hover:scale-105 hover:bg-purple-700 hover:shadow-purple-500/30 disabled:opacity-50 disabled:scale-100 disabled:shadow-none"
          >
            <Save size={18} />
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </header>

      <main className="mx-auto w-full max-w-[1600px] p-6 space-y-8 pb-10">

        {/* Error Banner */}
        {error && (
          <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-start gap-3 animate-in slide-in-from-top-2">
            <AlertTriangle className="text-red-600 shrink-0" />
            <div>
              <h3 className="font-bold text-red-700">Error</h3>
              <p className="text-sm text-red-600">{error}</p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 h-[calc(100vh-140px)]">

          {/* COLUMN 1: AI Architect & Context Info */}
          <div className="lg:col-span-4 flex flex-col gap-6 h-full overflow-y-auto pr-2">
            <AiArchitect
              architectInput={architectInput}
              setArchitectInput={setArchitectInput}
              onBuild={handleArchitectBuild}
              isWorking={isArchitectWorking}
            />
            <SystemContext />
          </div>

          {/* COLUMN 2: Main Editor (Output) */}
          <div className="lg:col-span-8 h-full">
            <PromptEditor
              systemPrompt={systemPrompt}
              setSystemPrompt={setSystemPrompt}
              loading={loading}
              successMsg={successMsg}
            />
          </div>
        </div>
      </main>
    </div>
  );
};

export default KnowledgeBasePage;