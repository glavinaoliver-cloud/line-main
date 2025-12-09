import React, { useState, useRef, useEffect } from 'react';
import { Sparkles, X, Copy, RefreshCw, ArrowRight, Lightbulb, MessageCircle } from 'lucide-react';

interface BrainstormMessage {
    role: 'user' | 'ai';
    content: string;
}

interface AiCopilotWidgetProps {
    history: BrainstormMessage[];
    input: string;
    onInputChange: (val: string) => void;
    onSubmit: (e: React.FormEvent) => void;
    loading: boolean;
    onCopyToChat: (text: string) => void;
    onClose?: () => void;
}

const AiCopilotWidget: React.FC<AiCopilotWidgetProps> = ({
    history,
    input,
    onInputChange,
    onSubmit,
    loading,
    onCopyToChat,
    onClose
}) => {
    const [isOpen, setIsOpen] = useState(false);
    const messagesEndRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (isOpen) {
            messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        }
    }, [history, isOpen]);

    return (
        <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end gap-4">
            {/* Chat Window */}
            {isOpen && (
                <div className="w-80 md:w-96 h-[500px] max-h-[80vh] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col overflow-hidden animate-in slide-in-from-bottom-10 fade-in duration-200">
                    {/* Header */}
                    <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-ai-50 to-white">
                        <h3 className="font-bold text-ai-900 flex items-center gap-2">
                            <Sparkles size={18} className="text-ai-600" />
                            AI Copilot
                        </h3>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
                        >
                            <X size={18} />
                        </button>
                    </div>

                    {/* Messages */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                        {history.length === 0 && (
                            <div className="text-center text-slate-400 mt-10 px-6">
                                <div className="w-12 h-12 bg-ai-50 rounded-2xl flex items-center justify-center mx-auto mb-4 text-ai-400">
                                    <Lightbulb size={24} />
                                </div>
                                <p className="text-sm font-medium text-slate-600 mb-1">How can I help?</p>
                                <p className="text-xs">"Draft a reply", "Summarize this chat", or "Suggest a solution"</p>
                            </div>
                        )}
                        {history.map((msg, idx) => (
                            <div key={idx} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                                <div className={`rounded-2xl px-4 py-3 text-sm max-w-[90%] shadow-sm ${msg.role === 'user'
                                    ? 'bg-ai-600 text-white rounded-br-none'
                                    : 'bg-white border border-slate-200 text-slate-800 rounded-bl-none'
                                    }`}>
                                    {msg.content}
                                </div>
                                {msg.role === 'ai' && (
                                    <button
                                        onClick={() => onCopyToChat(msg.content)}
                                        className="flex items-center gap-1.5 text-[10px] font-bold text-primary-600 hover:text-primary-700 mt-1.5 ml-1 bg-primary-50 px-2 py-1 rounded-full transition-colors"
                                    >
                                        <Copy size={10} /> COPY
                                    </button>
                                )}
                            </div>
                        ))}
                        {loading && (
                            <div className="flex items-center gap-2 text-ai-600 text-xs font-medium px-4">
                                <RefreshCw size={12} className="animate-spin" /> Thinking...
                            </div>
                        )}
                        <div ref={messagesEndRef} />
                    </div>

                    {/* Input */}
                    <div className="p-3 bg-white border-t border-slate-100">
                        <form onSubmit={onSubmit} className="relative flex items-center gap-2">
                            <input
                                type="text"
                                value={input}
                                onChange={(e) => onInputChange(e.target.value)}
                                placeholder="Ask AI..."
                                className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm focus:border-ai-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-ai-100 transition-all"
                            />
                            <button
                                type="submit"
                                disabled={loading || !input.trim()}
                                className="p-2.5 rounded-xl bg-ai-600 text-white hover:bg-ai-700 disabled:opacity-50 disabled:hover:bg-ai-600 transition-colors shadow-sm flex-shrink-0"
                            >
                                <ArrowRight size={18} />
                            </button>
                        </form>
                    </div>
                </div>
            )}

            {/* Floating Trigger Button */}
            <div className="flex items-center gap-2">
                {onClose && (
                    <button
                        onClick={(e) => {
                            e.stopPropagation();
                            onClose();
                        }}
                        className="p-2 bg-white text-slate-400 hover:text-red-500 rounded-full shadow-md border border-slate-200 transition-colors"
                        title="Close Copilot"
                    >
                        <X size={16} />
                    </button>
                )}
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className={`p-4 rounded-full shadow-lg transition-all transform hover:scale-105 active:scale-95 ${isOpen
                        ? 'bg-slate-800 text-white rotate-90'
                        : 'bg-gradient-to-r from-ai-600 to-primary-600 text-white'
                        }`}
                >
                    {isOpen ? <X size={24} /> : <Lightbulb size={24} fill="currentColor" className="text-yellow-200" />}
                </button>
            </div>
        </div>
    );
};

export default AiCopilotWidget;
