import React from 'react';
import { ChatSession } from '../../types';
import { Bot, BookOpen, Settings, LogOut, Search, AlertTriangle, MessageSquare, User as UserIcon, Trash } from 'lucide-react';

interface SidebarProps {
    sessions: ChatSession[];
    selectedSessionId: string | null;
    onSelectSession: (id: string) => void;
    onDeleteSession: (e: React.MouseEvent, id: string) => void;
    onNavigateSettings: () => void;
    onNavigateKnowledge: () => void;
    onSignOut: () => void;
    fetchError: string | null;
}

const Sidebar: React.FC<SidebarProps> = ({
    sessions,
    selectedSessionId,
    onSelectSession,
    onDeleteSession,
    onNavigateSettings,
    onNavigateKnowledge,
    onSignOut,
    fetchError
}) => {
    const getSentimentColor = (sentiment?: string) => {
        const s = (sentiment || '').toLowerCase();
        if (s.includes('positive')) return 'bg-green-100 text-green-700 ring-green-600/20';
        if (s.includes('negative') || s.includes('urgent')) return 'bg-red-100 text-red-700 ring-red-600/20';
        return 'bg-slate-100 text-slate-700 ring-slate-600/20';
    };

    return (
        <div className={`w-full md:w-80 flex flex-col border-r border-slate-200 bg-white flex-shrink-0 z-20 ${selectedSessionId ? 'hidden md:flex' : 'flex'}`}>
            {/* Sidebar Header */}
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white">
                <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-gradient-to-tr from-primary-500 to-ai-500 rounded-lg flex items-center justify-center text-white shadow-sm">
                        <Bot size={18} />
                    </div>
                    <h1 className="font-bold text-slate-800 tracking-tight">Kefir Link</h1>
                </div>
                <div className="flex gap-1">
                    <button onClick={onNavigateKnowledge} className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors" title="Knowledge Base">
                        <BookOpen size={18} />
                    </button>
                    <button onClick={onNavigateSettings} className="p-2 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors" title="Settings">
                        <Settings size={18} />
                    </button>
                    <button onClick={onSignOut} className="p-2 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors" title="Sign Out">
                        <LogOut size={18} />
                    </button>
                </div>
            </div>

            {/* Search Bar */}
            <div className="p-3 border-b border-slate-50">
                <div className="relative">
                    <Search className="absolute left-3 top-2.5 text-slate-400" size={16} />
                    <input
                        type="text"
                        placeholder="Search chats..."
                        className="w-full bg-slate-50 border border-slate-200 rounded-lg pl-9 pr-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary-100 focus:border-primary-300 transition-all"
                    />
                </div>
            </div>

            {/* Session List */}
            <div className="flex-1 overflow-y-auto scrollbar-thin scrollbar-thumb-slate-200">
                {fetchError ? (
                    <div className="p-4 m-4 rounded-xl bg-red-50 border border-red-100 text-sm text-red-600">
                        <div className="flex items-center gap-2 font-semibold mb-1">
                            <AlertTriangle size={16} /> Connection Error
                        </div>
                        <p>{fetchError}</p>
                    </div>
                ) : sessions.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-slate-400">
                        <MessageSquare size={32} className="mb-3 opacity-20" />
                        <p className="text-sm font-medium">No active chats</p>
                    </div>
                ) : (
                    <div className="divide-y divide-slate-50">
                        {sessions.map((sess) => (
                            <div
                                key={sess.id}
                                onClick={() => onSelectSession(sess.id)}
                                className={`group relative p-4 cursor-pointer transition-all hover:bg-slate-50 ${selectedSessionId === sess.id ? 'bg-primary-50/60 hover:bg-primary-50' : ''
                                    }`}
                            >
                                {/* Active Indicator Strip */}
                                {selectedSessionId === sess.id && (
                                    <div className="absolute left-0 top-0 bottom-0 w-1 bg-primary-500 rounded-r-full" />
                                )}

                                <div className="flex items-center gap-3 mb-2">
                                    {sess.picture_url ? (
                                        <img src={sess.picture_url} alt="Avatar" className="w-10 h-10 rounded-full object-cover border border-slate-200 shrink-0" />
                                    ) : (
                                        <div className="w-10 h-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                                            <UserIcon size={20} />
                                        </div>
                                    )}
                                    <div className="flex-1 min-w-0">
                                        <div className="flex justify-between items-start">
                                            <h3 className={`font-semibold text-sm truncate pr-2 ${selectedSessionId === sess.id ? 'text-primary-900' : 'text-slate-800'}`}>
                                                {sess.display_name || 'Guest User'}
                                            </h3>
                                            <span className="text-[10px] text-slate-400 whitespace-nowrap">
                                                {new Date(sess.last_message_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                                            </span>
                                        </div>
                                        {sess.status_message && (
                                            <p className="text-xs text-slate-500 truncate">{sess.status_message}</p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center justify-between pl-[52px]">
                                    <div className="flex items-center gap-2">
                                        {sess.is_human_mode && (
                                            <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-600 border border-red-200">
                                                HELP
                                            </span>
                                        )}
                                        {sess.sentiment && (
                                            <span className={`inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold ring-1 ring-inset ${getSentimentColor(sess.sentiment)}`}>
                                                {sess.sentiment}
                                            </span>
                                        )}
                                        {sess.tags && sess.tags.length > 0 && (
                                            <div className="flex items-center gap-1 flex-wrap">
                                                {sess.tags.slice(0, 3).map((tag, idx) => (
                                                    <span key={idx} className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                                                        {tag}
                                                    </span>
                                                ))}
                                                {sess.tags.length > 3 && (
                                                    <span className="text-[10px] text-slate-400">+{sess.tags.length - 3}</span>
                                                )}
                                            </div>
                                        )}
                                    </div>

                                    <button
                                        onClick={(e) => onDeleteSession(e, sess.id)}
                                        className="md:opacity-0 group-hover:opacity-100 p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-md transition-all"
                                        title="Delete Chat"
                                    >
                                        <Trash size={14} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>
        </div>
    );
};

export default Sidebar;
