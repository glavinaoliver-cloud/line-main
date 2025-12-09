import React from 'react';
import { Sparkles } from 'lucide-react';

interface AiCopilotSettingsProps {
    systemPrompt: string;
    onSystemPromptChange: (val: string) => void;
}

const AiCopilotSettings: React.FC<AiCopilotSettingsProps> = ({ systemPrompt, onSystemPromptChange }) => {
    return (
        <section className="rounded-2xl border border-slate-200 bg-white p-8 shadow-sm transition-shadow hover:shadow-md">
            <div className="mb-8 flex items-center gap-4 border-b border-slate-100 pb-6">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br from-ai-500 to-primary-600 text-white shadow-sm">
                    <Sparkles size={24} />
                </div>
                <div>
                    <h2 className="text-lg font-bold text-slate-800">AI Copilot Settings</h2>
                    <p className="text-sm text-slate-500">Customize the persona and behavior of your AI.</p>
                </div>
            </div>

            <div className="space-y-6">
                <div>
                    <label className="mb-2 block text-sm font-semibold text-slate-700">System Prompt</label>
                    <p className="mb-3 text-xs text-slate-500">
                        Define how the AI should behave, its tone, and what it knows. This applies to both the automated replies and the brainstorming sidebar.
                    </p>
                    <textarea
                        value={systemPrompt}
                        onChange={(e) => onSystemPromptChange(e.target.value)}
                        rows={12}
                        placeholder="You are a helpful assistant..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 p-4 font-mono text-sm focus:border-ai-500 focus:bg-white focus:outline-none focus:ring-4 focus:ring-ai-50 transition-all leading-relaxed"
                    />
                </div>
            </div>
        </section>
    );
};

export default AiCopilotSettings;
