import React from 'react';
import { Cpu, Sparkles } from 'lucide-react';

interface AiArchitectProps {
    architectInput: string;
    setArchitectInput: (val: string) => void;
    onBuild: () => void;
    isWorking: boolean;
}

const AiArchitect: React.FC<AiArchitectProps> = ({
    architectInput,
    setArchitectInput,
    onBuild,
    isWorking
}) => {
    return (
        <div className="rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-700 p-6 text-white shadow-xl flex flex-col border border-white/10 relative overflow-hidden shrink-0">
            {/* Background decoration */}
            <div className="absolute top-0 right-0 -mr-16 -mt-16 w-64 h-64 bg-white/10 rounded-full blur-3xl pointer-events-none"></div>

            <div className="relative z-10 flex items-center gap-3 mb-6">
                <div className="p-2 bg-white/10 rounded-lg backdrop-blur-sm">
                    <Cpu size={24} className="text-purple-200" />
                </div>
                <div>
                    <h2 className="font-bold text-xl">AI Architect</h2>
                    <p className="text-xs text-purple-200 font-medium">Knowledge Base Builder</p>
                </div>
            </div>

            <p className="relative z-10 text-sm text-purple-100 mb-6 leading-relaxed bg-white/5 p-4 rounded-xl border border-white/10">
                <span className="font-bold text-white">Don't write the prompt manually.</span> Paste your messy notes, website copy, pricing list, or policies below. The Architect will restructure it into the most efficient format for the bot.
            </p>

            <textarea
                value={architectInput}
                onChange={(e) => setArchitectInput(e.target.value)}
                className="relative z-10 w-full rounded-xl bg-white/10 border border-white/20 p-4 text-sm text-white placeholder-purple-200/50 focus:outline-none focus:ring-2 focus:ring-white/50 focus:bg-white/20 resize-none mb-4 transition-all h-32"
                placeholder="Paste raw data here...&#10;- Kefir is $120&#10;- Shipping is $160&#10;- We don't ship Sundays&#10;- If user is angry, escalate..."
            />

            <button
                onClick={onBuild}
                disabled={isWorking}
                className="relative z-10 w-full flex items-center justify-center gap-2 rounded-xl bg-white py-4 text-sm font-bold text-purple-700 hover:bg-purple-50 transition-all shadow-lg hover:shadow-xl disabled:opacity-70 disabled:cursor-not-allowed"
            >
                {isWorking ? <Sparkles size={18} className="animate-spin" /> : <Sparkles size={18} />}
                {isWorking ? "Architecting..." : "Auto-Structure Knowledge"}
            </button>
        </div>
    );
};

export default AiArchitect;
