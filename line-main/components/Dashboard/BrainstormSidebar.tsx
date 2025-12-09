import React, { useRef, useEffect } from 'react';
import { Sparkles, X, Copy, RefreshCw, ArrowRight } from 'lucide-react';

interface BrainstormMessage {
    role: 'user' | 'ai';
    content: string;
}

interface BrainstormSidebarProps {
    isOpen: boolean;
    onClose: () => void;
    history: BrainstormMessage[];
    input: string;
    onInputChange: (val: string) => void;
    onSubmit: (e: React.FormEvent) => void;
    loading: boolean;
    onCopyToChat: (text: string) => void;
}

const BrainstormSidebar: React.FC<BrainstormSidebarProps> = ({
    isOpen,
    onClose,
    history,
    input,
    onInputChange,
    onSubmit,
    loading,
    onCopyToChat
}) => {
    const brainstormEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        brainstormEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [history]);

    if (!isOpen) return null;

    return (
        <div className="fixed inset-0 md:static md:inset-auto md:w-96 border-l border-slate-200 bg-white flex flex-col shadow-xl z-40 animate-in slide-in-from-right-full md:animate-none">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-ai-50/50">
                <h3 className="font-bold text-ai-900 flex items-center gap-2">
                    <Sparkles size={18} className="text-ai-600" />
                    AI Copilot
                </h3>
                <button onClick={onClose} className="text-slate-400 hover:text-slate-600 p-2 rounded-md hover:bg-slate-100 transition-colors">
                    <X size={20} />
                </button>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-6 bg-slate-50/50">
                {history.length === 0 && (
                    <div className="text-center text-slate-400 mt-10 px-6">
                        <div className="w-12 h-12 bg-ai-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-ai-400">
                            <Sparkles size={24} />
                        </div>
                        <p className="text-sm font-medium text-slate-600 mb-1">Ask for advice</p>
                        <p className="text-xs">"Draft a polite refusal for a refund" or "Summarize the user's problem"</p>
                    </div>
                )}
                {history.map((msg, idx) => (
                    <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                        <div className={`rounded-2xl px-4 py-3 text-sm max-w-[90%] shadow-sm ${msg.role === 'user'
                            ? 'bg-white text-slate-700 border border-slate-200 rounded-br-none'
                            : 'bg-gradient-to-br from-ai-50 to-white border border-ai-100 text-slate-800 rounded-bl-none'
                            }`}>
                            {msg.content}
                        </div>
                        {msg.role === 'ai' && (
                            <button
                                onClick={() => onCopyToChat(msg.content)}
                                className="flex items-center gap-1.5 text-[10px] font-bold text-primary-600 hover:text-primary-700 mt-2 ml-1 bg-primary-50 px-2 py-1 rounded-full transition-colors"
                            >
                                <Copy size={10} /> COPY TO CHAT
                            </button>
                        )}
                    </div>
                ))}
                {loading && (
                    <div className="flex items-center gap-2 text-ai-600 text-xs font-medium px-4">
                        <RefreshCw size={12} className="animate-spin" /> Generating suggestion...
                    </div>
                )}
                <div ref={brainstormEndRef} />
            </div>

            <div className="p-4 bg-white border-t border-slate-100">
                <form onSubmit={onSubmit} className="relative">
                    <textarea
                        value={input}
                        onChange={(e) => onInputChange(e.target.value)}
                        placeholder="Ask Copilot..."
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm focus:border-ai-400 focus:bg-white focus:outline-none focus:ring-4 focus:ring-ai-50 resize-none h-24 transition-all"
                        onKeyDown={(e) => {
                            if (e.key === 'Enter' && !e.shiftKey) {
                                e.preventDefault();
                                onSubmit(e);
                            }
                        }}
                    />
                    <button
                        type="submit"
                        disabled={loading || !input.trim()}
                        className="absolute right-2 bottom-2 p-2 rounded-lg bg-ai-600 text-white hover:bg-ai-700 disabled:opacity-50 disabled:hover:bg-ai-600 transition-colors shadow-sm"
                    >
                        <ArrowRight size={16} />
                    </button>
                </form>
            </div>
        </div>
    );
};

export default BrainstormSidebar;
