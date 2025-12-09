import React from 'react';
import { Terminal, CheckCircle, Layers, Info, Zap } from 'lucide-react';

interface PromptEditorProps {
    systemPrompt: string;
    setSystemPrompt: (val: string) => void;
    loading: boolean;
    successMsg: string | null;
}

const PromptEditor: React.FC<PromptEditorProps> = ({
    systemPrompt,
    setSystemPrompt,
    loading,
    successMsg
}) => {
    // Gemini Token Heuristic: ~4 characters per token
    const estimatedTokens = Math.ceil(systemPrompt.length / 4);
    const CACHE_THRESHOLD = 32768;

    return (
        <section className="rounded-2xl border border-slate-200 bg-white shadow-lg h-full flex flex-col overflow-hidden transition-shadow hover:shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 bg-slate-50/50 px-6 py-4">
                <div className="flex items-center gap-2">
                    <Terminal size={18} className="text-slate-500" />
                    <h2 className="font-bold text-slate-700 text-sm uppercase tracking-wide">System Instruction (Live)</h2>
                </div>
                <div className="flex items-center gap-3">
                    {successMsg && (
                        <span className="flex items-center gap-1.5 text-xs font-bold text-green-600 bg-green-50 px-2.5 py-1 rounded-full border border-green-100 animate-in fade-in">
                            <CheckCircle size={12} /> {successMsg}
                        </span>
                    )}
                    <span className="text-xs font-medium text-slate-500 border border-slate-200 bg-white px-2.5 py-1 rounded-md shadow-sm">Markdown Mode</span>
                </div>
            </div>

            <div className="flex-1 relative group">
                <textarea
                    value={systemPrompt}
                    onChange={(e) => setSystemPrompt(e.target.value)}
                    disabled={loading}
                    className="absolute inset-0 w-full h-full resize-none p-8 font-mono text-sm leading-relaxed text-slate-800 focus:outline-none selection:bg-purple-100 selection:text-purple-900"
                    placeholder="Loading system prompt..."
                />
            </div>

            {/* Token Usage Footer */}
            <div className="bg-white border-t border-slate-100 px-6 py-4 flex items-center justify-between text-xs text-slate-500">
                <div className="flex items-center gap-2">
                    <Layers size={14} className={estimatedTokens > CACHE_THRESHOLD ? "text-purple-600" : "text-slate-400"} />
                    <span>
                        Token Count: <strong className={`font-mono text-sm ${estimatedTokens > CACHE_THRESHOLD ? "text-purple-600" : "text-slate-700"}`}>{estimatedTokens.toLocaleString()}</strong>
                    </span>
                </div>
                <div className="flex items-center gap-1.5">
                    {estimatedTokens < CACHE_THRESHOLD ? (
                        <span className="flex items-center gap-1.5 text-slate-500 bg-slate-100 px-3 py-1.5 rounded-full font-medium">
                            <Info size={14} /> Efficient Mode
                        </span>
                    ) : (
                        <span className="flex items-center gap-1.5 text-purple-700 font-bold bg-purple-50 px-3 py-1.5 rounded-full border border-purple-100">
                            <Zap size={14} className="fill-current" /> Context Cache Active (High Performance)
                        </span>
                    )}
                </div>
            </div>
        </section>
    );
};

export default PromptEditor;
