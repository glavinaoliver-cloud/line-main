import React, { useState } from 'react';
import { ChatSession, Message } from '../../types';
import { ArrowLeft, User as UserIcon, Activity, Bot, BookOpen, Settings, ChevronRight, ChevronLeft, Lightbulb } from 'lucide-react';
import MessageList from './MessageList';
import InputArea from './InputArea';
import CustomerNotes from './CustomerNotes';
import TagManager from './TagManager';

interface ChatAreaProps {
    selectedSession: ChatSession | undefined;
    messages: Message[];
    analyzing: boolean;
    onTriggerAnalysis: () => void;
    onToggleHumanMode: () => void;
    onBack: () => void;
    onImageClick: (url: string) => void;
    newMessage: string;
    setNewMessage: (val: string) => void;
    sending: boolean;
    onSendMessage: (e: React.FormEvent) => void;
    onFileUpload: (e: React.ChangeEvent<HTMLInputElement>) => void;
    onNavigateSettings: () => void;
    onNavigateKnowledge: () => void;
    // New Props
    onSaveNotes: (notes: string) => Promise<void>;
    onGenerateNotes: () => Promise<string>;
    onAddTag: (tag: string) => Promise<void>;
    onRemoveTag: (tag: string) => Promise<void>;
    showCopilot?: boolean;
    onToggleCopilot?: () => void;
}

const ChatArea: React.FC<ChatAreaProps> = ({
    selectedSession,
    messages,
    analyzing,
    onTriggerAnalysis,
    onToggleHumanMode,
    onBack,
    onImageClick,
    newMessage,
    setNewMessage,
    sending,
    onSendMessage,
    onFileUpload,
    onNavigateSettings,
    onNavigateKnowledge,
    onSaveNotes,
    onGenerateNotes,
    onAddTag,
    onRemoveTag,
    showCopilot,
    onToggleCopilot
}) => {
    const [showDetails, setShowDetails] = useState(true);

    return (
        <div className={`flex-1 flex flex-col h-full relative ${selectedSession?.is_human_mode ? 'bg-orange-50/50' : 'bg-slate-50/50'} ${!selectedSession ? 'hidden md:flex' : 'flex'}`}>
            {selectedSession ? (
                <div className="flex h-full">
                    {/* Main Chat Column */}
                    <div className="flex-1 flex flex-col min-w-0">
                        {/* Chat Header */}
                        <div className="h-16 px-4 md:px-6 border-b border-slate-200 bg-white/80 backdrop-blur-md sticky top-0 z-10 flex items-center justify-between shadow-sm">
                            <div className="flex items-center gap-3">
                                <button onClick={onBack} className="md:hidden p-2 -ml-2 text-slate-500 hover:bg-slate-100 rounded-lg">
                                    <ArrowLeft size={20} />
                                </button>

                                {selectedSession.picture_url ? (
                                    <img src={selectedSession.picture_url} alt="Profile" className="h-10 w-10 rounded-full object-cover border border-slate-200 shrink-0" />
                                ) : (
                                    <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 border border-slate-200 shrink-0">
                                        <UserIcon size={20} />
                                    </div>
                                )}
                                <div className="min-w-0">
                                    <h2 className="font-bold text-slate-800 text-sm truncate max-w-[120px] md:max-w-xs">
                                        {selectedSession.display_name || 'Unknown User'}
                                    </h2>
                                    <div className="flex items-center gap-2 text-xs text-slate-500">
                                        {selectedSession.language && (
                                            <span className="px-1.5 py-0.5 bg-slate-100 rounded text-[10px] font-medium uppercase text-slate-600 border border-slate-200">
                                                {selectedSession.language}
                                            </span>
                                        )}
                                        <span className="flex items-center gap-1">
                                            {analyzing ? <Activity size={10} className="animate-pulse text-primary-500" /> : <Activity size={10} />}
                                            {analyzing ? "Analyzing..." : (selectedSession.sentiment || "Neutral")}
                                        </span>
                                    </div>
                                </div>
                            </div>

                            <div className="flex items-center gap-2 md:gap-3">
                                <button
                                    onClick={onToggleCopilot}
                                    className={`p-2 rounded-lg transition-all ${showCopilot ? 'bg-ai-100 text-ai-600' : 'text-slate-400 hover:text-slate-600 hover:bg-slate-50'}`}
                                    title="Toggle AI Copilot"
                                >
                                    <Lightbulb size={20} className={showCopilot ? "fill-current" : ""} />
                                </button>

                                <button
                                    onClick={() => setShowDetails(!showDetails)}
                                    className={`p-2 rounded-lg transition-all md:hidden ${showDetails ? 'bg-slate-100 text-slate-700' : 'text-slate-400'}`}
                                >
                                    <ChevronRight size={20} />
                                </button>

                                <button
                                    onClick={onToggleHumanMode}
                                    className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm font-medium transition-all shadow-sm ${selectedSession.is_human_mode
                                        ? 'bg-green-600 text-white hover:bg-green-700'
                                        : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                                        }`}
                                >
                                    {selectedSession.is_human_mode ? (
                                        <> <Bot size={16} /> <span className="hidden md:inline">Resume AI</span> </>
                                    ) : (
                                        <> <UserIcon size={16} /> <span className="hidden md:inline">Take Over</span> </>
                                    )}
                                </button>
                            </div>
                        </div>

                        <MessageList
                            messages={messages}
                            selectedSession={selectedSession}
                            onImageClick={onImageClick}
                        />

                        <InputArea
                            value={newMessage}
                            onChange={setNewMessage}
                            onSendMessage={onSendMessage}
                            onFileUpload={onFileUpload}
                            sending={sending}
                        />
                    </div>

                    {/* Customer Details Column (Right Side) */}
                    {showDetails && (
                        <div className="absolute inset-0 z-20 bg-slate-50 p-4 overflow-y-auto md:static md:w-80 md:border-l md:border-slate-200 md:block">
                            <button
                                onClick={() => setShowDetails(false)}
                                className="md:hidden mb-4 flex items-center gap-2 text-slate-500 hover:text-slate-800 transition-colors"
                            >
                                <ArrowLeft size={20} /> Back to Chat
                            </button>

                            <CustomerNotes
                                initialNotes={selectedSession.summary || ''}
                                sessionId={selectedSession.id}
                                onSave={onSaveNotes}
                                onGenerate={onGenerateNotes}
                            />
                            <TagManager
                                tags={selectedSession.tags || []}
                                onAddTag={onAddTag}
                                onRemoveTag={onRemoveTag}
                            />
                        </div>
                    )}
                </div>
            ) : (
                <div className="flex h-full flex-col items-center justify-center text-slate-400 bg-slate-50/50 p-6 text-center">
                    <div className="w-20 h-20 md:w-24 md:h-24 bg-white rounded-3xl shadow-sm border border-slate-100 flex items-center justify-center mb-6">
                        <Bot size={40} className="text-primary-200 md:w-12 md:h-12" />
                    </div>
                    <h3 className="text-xl font-bold text-slate-800 mb-2">Welcome to Kefir Link</h3>
                    <p className="text-slate-500 max-w-xs text-center mb-8">Select a conversation from the sidebar to start managing support requests.</p>

                    <div className="flex flex-col md:flex-row gap-4 w-full md:w-auto">
                        <button onClick={onNavigateKnowledge} className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:border-primary-300 hover:text-primary-600 transition-all shadow-sm">
                            <BookOpen size={16} /> Knowledge Base
                        </button>
                        <button onClick={onNavigateSettings} className="flex items-center justify-center gap-2 px-4 py-3 bg-white border border-slate-200 rounded-xl text-sm font-medium text-slate-600 hover:border-primary-300 hover:text-primary-600 transition-all shadow-sm">
                            <Settings size={16} /> Settings
                        </button>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ChatArea;
